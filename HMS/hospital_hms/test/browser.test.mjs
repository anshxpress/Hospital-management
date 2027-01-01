import test from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { once } from 'node:events'
import { createServer as httpServer } from 'node:http'
import { createServer as viteServer } from 'vite'
import { chromium } from 'playwright-core'

const api = createRequire(new URL('../../hospital_hms_api/package.json', import.meta.url))

test('Sprint 5 in Chrome with an isolated API and MySQL', { timeout: 180000 }, async t => {
  const sql = await api('./test/mysql')(t)
  const password = 'example-test-password'
  const hash = await api('bcryptjs').hash(password + process.env.SECRET_KEY, 4)
  for (const role of ['ADMIN', 'RECEPTIONIST', 'LAB', 'ACCOUNTANT', 'DOCTOR']) {
    await sql.query('INSERT INTO users(username,full_name,email,password_hash,user_type) VALUES (?,?,?,?,?)',
      [role, 'Test ' + role, role.toLowerCase() + '@example.invalid', hash, role])
  }
  await sql.query(`
    INSERT INTO departments (department_name,department_code) VALUES ('General','GEN');
    INSERT INTO doctors (full_name,specialization,department_id,license_number) VALUES ('Doctor Example','General',1,'REG-100');
    INSERT INTO patients (full_name,mobile,email) VALUES ('First Example','1000000000','one@example.invalid');
    INSERT INTO wards (ward_name,ward_type,floor_number) VALUES ('Example Ward','General',1);
    INSERT INTO rooms (ward_id,room_number,total_beds,status) VALUES (1,'R1',2,'AVAILABLE');
    INSERT INTO beds (room_id,bed_number,status,daily_charge) VALUES (1,'B1','AVAILABLE',15);
  `)

  const server = httpServer()
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const backend = 'http://127.0.0.1:' + server.address().port
  process.env.VITE_API_BASE_URL = backend
  let vite, browser, pool
  try {
    vite = await viteServer({ server: { host:'127.0.0.1', port:0, hmr:false }, logLevel:'error' })
    await vite.listen()
    const origin = 'http://127.0.0.1:' + vite.httpServer.address().port
    process.env.FRONTEND_ORIGINS = origin
    const mailbox = []
    api('./app').locals.recoveryMail = {origin,send:(to,link)=>mailbox.push({to,link})}
    server.on('request', api('./app'))
    pool = api('./src/config/db')
    browser = await chromium.launch({ channel:process.env.HMS_BROWSER || 'chrome', headless:true })
    const run = async (role, work, expired = false) => {
      const context = await browser.newContext({ baseURL:origin })
      const page = await context.newPage()
      page.setDefaultTimeout(9000)
      const errors = []
      page.on('pageerror', e => errors.push(e.message))
      page.on('response', r => {
        if (expired && r.url() === backend + '/auth/refresh' && r.status() === 401) return
        if (r.url().startsWith(backend) && r.status() >= 400) errors.push(r.status() + ' ' + r.url().slice(backend.length))
      })
      page.on('dialog', dialog => dialog.accept())
      await context.route('**/*', route => {
        const url = new URL(route.request().url())
        return [origin, backend].includes(url.origin) ? route.continue() : route.abort()
      })
      await page.addInitScript(() => { window.print = () => { document.title = 'Print requested' } })
      try {
        await page.goto('/login')
        await page.locator('input[type=email]').fill(role + '@example.invalid')
        await page.locator('input[type=password]').fill(password)
        await page.locator('button[type=submit]').click()
        await page.waitForURL('/' + role + '/dashboard')
        await page.reload()
        await page.locator('.content').first().waitFor()
        assert.equal(new URL(page.url()).pathname, '/' + role + '/dashboard')
        await work(page)
        assert.deepEqual(errors, [])
      } catch (error) {
        console.error('Failed screen', new URL(page.url()).pathname, errors)
        throw error
      } finally {
        await context.close()
      }
    }

    await t.test('regular sign-in keeps demo credentials off the API', async () => {
      const page = await browser.newPage({baseURL:origin})
      try {
        page.setDefaultTimeout(9000)
        const requests = []
        await page.route('**/*',route=>{
          const url = new URL(route.request().url())
          if (url.pathname === '/auth/login') requests.push(url.pathname)
          return url.origin === origin ? route.continue() : route.abort()
        })
        await page.goto('/login')
        const email = page.locator('input[type=email]')
        await email.fill('ADMIN@demo.invalid')
        await page.locator('input[type=password]').fill('synthetic-password')
        const link = page.getByRole('link',{name:'Open local demo'})
        assert.equal(await link.getAttribute('href'),'http://127.0.0.1:5184/login')
        assert.ok(await page.locator('button[type=submit]').isDisabled())
        await page.locator('form').dispatchEvent('submit')
        await email.fill('admin@example.invalid')
        assert.ok(await page.locator('button[type=submit]').isEnabled())
        assert.deepEqual(requests,[])
      } finally {
        await page.close()
      }
    })

    await t.test('doctor registration requires a supplied number and persists it', () => run('admin', async page => {
      await page.goto('/admin/doctors')
      await page.getByRole('button',{name:'Add Doctor'}).click()
      const form = page.locator('form').filter({has:page.locator('input[name=licenseNumber]')})
      await form.locator('[name=name]').fill('Registration Example')
      await form.locator('[name=email]').fill('registered@example.invalid')
      await form.locator('[name=specialization]').selectOption('Cardiologist')
      await form.locator('[name=department]').selectOption('General')
      assert.equal(await form.locator('[name=licenseNumber]').evaluate(input => input.required), true)
      await form.locator('[name=licenseNumber]').fill('REG-321')
      await form.locator('button[type=submit]').click()
      await page.getByText('Registration Example',{exact:true}).first().waitFor()
      assert.equal((await sql.query("SELECT license_number FROM doctors WHERE email='registered@example.invalid'"))[0][0].license_number,'REG-321')
    }))

    await t.test('admin adds outpatient hours', () => run('admin', async page => {
      await page.goto('/admin/doctors/DOC-001')
      await page.getByText('Add weekly hours').click()
      await page.locator('[name=start_time]').fill('09:00')
      await page.locator('[name=end_time]').fill('10:00')
      await page.getByText('Save hours').click()
      await page.getByText(/15 min slots/).waitFor()
    }))

    await t.test('reception registers a patient and books an open slot', () => run('receptionist', async page => {
      await page.goto('/receptionist/patients/create')
      await page.getByPlaceholder('Enter full name').fill('Second Example')
      await page.getByPlaceholder('Enter email').fill('second@example.invalid')
      await page.getByPlaceholder('Enter phone number').fill('2000000000')
      await page.getByLabel('Date of birth').fill('1990-05-14')
      await page.getByRole('button', {name:'Register Patient'}).click()
      await page.getByText('Second Example', {exact:true}).first().waitFor()
      assert.equal((await sql.query("SELECT DATE_FORMAT(date_of_birth,'%Y-%m-%d') AS dob FROM patients WHERE patient_id=2"))[0][0].dob,'1990-05-14')
      await page.goto('/receptionist/appointments/new')
      const selects = page.locator('form select')
      await selects.nth(0).selectOption('2')
      await selects.nth(1).selectOption('1')
      await page.locator('form input[type=date]').fill('2099-01-05')
      await selects.nth(2).selectOption('09:15')
      await page.locator('form button[type=submit]').click()
      await page.waitForURL('/receptionist/appointments')
      await page.locator('tbody').getByText('Second Example').first().waitFor()
    }))

    await t.test('check-in and queue show the correct patient and doctor', () => run('receptionist', async page => {
      await sql.query("INSERT INTO appointments(patient_id,doctor_id,appointment_date,appointment_time,status) VALUES(1,1,CURDATE(),'10:30','Confirmed')")
      await page.goto('/receptionist/checkin')
      const row = page.locator('tbody tr').filter({ hasText:'First Example' })
      await row.getByText('Doctor Example').waitFor()
      await row.getByRole('button', { name:'Check-In' }).click()
      await page.getByText('No pending check-ins for today').waitFor()
      await page.goto('/receptionist/dashboard')
      await page.locator('tbody tr').filter({ hasText:'First Example' }).getByText('Doctor Example').waitFor()
    }))

    await t.test('patient profile and policy attachment stay on the same record', () => run('admin', async page => {
      await page.goto('/admin/patients/1')
      await page.getByRole('link', {name:'Add insurance'}).click()
      for (const [key,value] of Object.entries({provider_name:'Test Provider', policy_number:'SYN-1',coverage_amount:'1000.00',expiry_date:'2099-01-05'})) {
        await page.locator('[name='+key+']').fill(value)
      }
      await page.getByRole('button', {name:'Save', exact:true}).click()
      await page.waitForURL('/admin/patients/1')
      await page.getByText('Test Provider').waitFor()
      await page.getByRole('link', {name:'Book appointment'}).click()
      await page.waitForFunction(() => document.querySelector('form select')?.value === '1')
    }))

    await t.test('administrator grants and removes record access', () => run('admin', async page => {
      await page.goto('/admin/users')
      await page.getByRole('button', { name:'Patient access' }).click()
      await page.getByLabel('Patient to assign').selectOption('1')
      await page.getByRole('button', { name:'Grant access' }).click()
      await page.getByRole('button', { name:'Remove access' }).waitFor()
      const [[grant]] = await sql.query('SELECT user_id,patient_id FROM patient_access')
      assert.equal(grant.user_id, 5)
      assert.equal(grant.patient_id, 1)
      await page.getByRole('button', { name:'Remove access' }).click()
      await page.getByText('No patient records assigned.').waitFor()
      assert.equal((await sql.query('SELECT * FROM patient_access'))[0].length, 0)
    }))

    await t.test('admit, record treatment, discharge and verify list', () => run('admin', async page => {
      await page.goto('/admin/ipd/admit')
      for (const name of ['patient_id','doctor_id','ward_id']) await page.locator('[name='+name+']').selectOption('1')
      await page.locator('form select').nth(4).selectOption('1')
      await page.locator('[name=bed_id]').selectOption('1')
      await page.locator('[name=initial_deposit]').fill('5.25')
      await page.locator('form button[type=submit]').click()
      await page.getByLabel('View admission').click()
      await page.getByText('Record treatment', {exact:true}).click()
      await page.locator('[name=name]').fill('Example charge')
      await page.locator('[name=date]').fill(new Date().toISOString().slice(0,10))
      await page.locator('[name=amount]').fill('12.50')
      await page.getByRole('button', {name:'Save treatment'}).click()
      await page.getByText('Example charge').waitFor()
      await page.getByRole('button', {name:'Discharge patient'}).click()
      await page.getByText(/DISCHARGED/).first().waitFor()
      await page.goto('/admin/ipd/discharges')
      await page.locator('tbody').getByText('First Example').waitFor()
    }))

    await t.test('lab creates a request and records a result', () => run('lab', async page => {
      await page.goto('/lab/tests')
      await page.getByText('New test request').click()
      for (const [name, value] of Object.entries({patient_id:'1',testname:'Example test',testcategory:'Example',referredby:'Doctor Example'})) {
        await page.locator('[name='+name+']').fill(value)
      }
      await page.getByRole('button', {name:'Create request'}).click()
      await page.getByText('Example test', {exact:true}).first().waitFor()
      await page.getByRole('button',{name:'Start processing'}).click()
      await page.locator('tbody').getByText('Processing',{exact:true}).waitFor()
      await page.goto('/lab/results/new')
      await page.locator('.content select').first().selectOption('1')
      await page.locator('[name=performedby]').fill('Test technician')
      await page.locator('[name=reportdate]').fill('2099-01-05')
      await page.locator('[name=report]').setInputFiles({
        name:'report.pdf',mimeType:'application/pdf',buffer:Buffer.from('%PDF-1.4\nExample result\n%%EOF')
      })
      await page.getByRole('button', {name:'Save Result'}).click()
      await page.waitForURL('/lab/dashboard')
      await page.goto('/lab/results')
      await page.locator('tbody').getByText('Example test').first().waitFor()
      const downloaded = page.waitForEvent('download')
      await page.getByRole('button',{name:'Download PDF'}).click()
      assert.equal((await downloaded).suggestedFilename(),'report-1.pdf')
    }))

    await t.test('logout revokes the cookie and prevents navigation back to protected content', () => run('admin', async page => {
      await page.locator('.profile-dropdown > a').first().click()
      const logout = page.waitForResponse(r => r.url() === backend + '/auth/logout' && r.status() === 200)
      await page.getByRole('button', {name:'Sign Out'}).click()
      await logout
      await page.waitForURL('/login')
      assert.equal((await page.context().cookies()).some(cookie => cookie.name === 'jwt'), false)
      await page.goto('/admin/patients')
      await page.locator('input[type=password]').waitFor()
      assert.equal(new URL(page.url()).pathname, '/login')
    }))

    await t.test('expired session returns to login and clears cached identity', () => run('admin', async page => {
      // Let both authenticated dashboard requests finish before expiring the session.
      await page.locator('.content table tbody tr:not(:has(.spinner-border))').first().waitFor()
      await sql.query("UPDATE refresh_tokens SET is_revoked=1 WHERE user_id=(SELECT user_id FROM users WHERE username='ADMIN')")
      const expired = page.waitForResponse(r => r.url() === backend + '/auth/refresh' && r.status() === 401)
      await page.reload()
      await expired
      await page.waitForURL('/login')
      assert.equal(await page.evaluate(() => localStorage.getItem('hms-session')), null)
    }, true))

    await t.test('accountant imports charges and requests print', () => run('accountant', async page => {
      await page.goto('/accountant/invoices/new')
      await page.locator('form select').first().selectOption('1')
      await page.getByLabel('Import charges').selectOption('admission-1')
      await page.locator('form button[type=submit]').click()
      await page.getByText('Example charge').waitFor()
      await page.waitForFunction(() => document.title === 'Print requested')
      assert.equal((await sql.query('SELECT net_amount FROM billing'))[0][0].net_amount, '27.50')
      await page.getByText('Balance due Rs. 22.25').waitFor()
      await page.locator('[name=amount]').fill('22.25')
      await page.locator('[name=method]').fill('Cash')
      await page.getByRole('button',{name:'Record payment'}).click()
      await page.getByText('Balance due Rs. 0.00').waitFor()
      assert.equal((await sql.query('SELECT payment_status FROM billing'))[0][0].payment_status, 'Paid')
    }))

    await t.test('accountant returns only the unused deposit on a bed-only stay', () => run('accountant', async page => {
      const [stay] = await sql.query(`INSERT INTO admissions
        (patient_id,doctor_id,room_id,bed_id,admission_date,discharge_date,initial_deposit,bed_daily_rate,status)
        VALUES (2,1,1,1,NOW()-INTERVAL 24 HOUR,NOW(),20.25,15,'DISCHARGED')`)
      await page.goto('/accountant/invoices/new')
      await page.locator('form select').first().selectOption('2')
      await page.getByLabel('Import charges').selectOption('admission-' + stay.insertId)
      await page.getByText('Refund due Rs. 5.25').waitFor()
      await page.locator('form button[type=submit]').click()
      await page.getByRole('button',{name:'Record refund'}).waitFor()
      await page.waitForFunction(() => document.title === 'Print requested')
      await page.locator('[name=amount]').fill('5.25')
      await page.locator('[name=method]').fill('Card')
      await page.getByRole('button',{name:'Record refund'}).click()
      await page.getByText('Refunds Rs. 5.25').waitFor()
      await page.getByText('Balance due Rs. 0.00').waitFor()
      assert.equal(await page.getByRole('button',{name:'Record refund'}).count(),0)
    }))

    await t.test('admissions and discharges show retry instead of false empty lists', () => run('admin',async page => {
      for (const [screen,path] of [['admissions','list'],['discharges','discharges']]) {
        const url = backend+'/api/ipd/'+path
        await page.route(url,route=>route.abort())
        await page.goto('/admin/ipd/'+screen)
        await page.getByText('Unable to load '+screen+'.',{exact:false}).waitFor()
        await page.unroute(url)
        await page.getByRole('button',{name:'Retry'}).click()
        await page.locator('tbody').getByText('First Example').waitFor()
      }
    }))

    await t.test('location lookups recover from a failed IPD request', () => run('admin',async page => {
      await page.route(backend+'/api/ipd/wards',route=>route.abort())
      await page.goto('/admin/ipd/admit')
      await page.getByText(/Unable to load patients/).waitFor()
      await page.unroute(backend+'/api/ipd/wards')
      await page.getByRole('button',{name:'Retry'}).click()
      await page.locator('[name=ward_id]').selectOption('1')
      await page.route(backend+'/api/ipd/available-beds/1',route=>route.abort())
      await page.locator('form select').nth(4).selectOption('1')
      await page.getByText(/Unable to load rooms/).waitFor()
      await page.unroute(backend+'/api/ipd/available-beds/1')
      await page.getByRole('button',{name:'Retry'}).click()
      await page.locator('[name=bed_id]').selectOption('1')
    }))

    await t.test('admin links doctor and grants patient access',()=>run('admin',async page=>{
      await page.goto('/admin/users')
      await page.getByRole('button',{name:'Patient access'}).click()
      await page.getByLabel('Doctor profile').selectOption('1')
      await page.getByRole('button',{name:'Link profile'}).click()
      await page.getByText('Profile linked.').waitFor()
      await page.getByLabel('Patient to assign').selectOption('1')
      await page.getByRole('button',{name:'Grant access'}).click()
      await page.getByRole('button',{name:'Remove access'}).waitFor()
    }))

    await t.test('doctor drafts, orders, reloads, signs, prints and appends a correction',()=>run('doctor',async page=>{
      await page.getByText('Open appointments').click()
      await page.getByText('Start consultation').click()
      for (const [name,value] of Object.entries({complaint:'Example complaint',diagnosis:'Example assessment',plan:'Example plan'})) {
        await page.locator('[name='+name+']').fill(value)
      }
      await page.getByText('Add medicine',{exact:true}).click()
      for (const label of ['Medicine and strength','Dose','Route','Frequency','Duration']) {
        await page.getByLabel(label,{exact:true}).fill('Example '+label)
      }
      await page.getByLabel(/Total units to supply/).fill('3')
      await page.getByRole('button',{name:'Save draft'}).click()
      await page.getByText('Draft saved.',{exact:true}).waitFor()
      await page.reload()
      await page.locator('[name=testname]').fill('Clinical example')
      await page.locator('[name=testcategory]').fill('Example')
      await page.getByRole('button',{name:'Order test'}).click()
      await page.getByText('Order sent to the lab.').waitFor()
      await page.getByRole('button',{name:'Sign and complete visit'}).click()
      await page.getByText('Example assessment',{exact:true}).waitFor()
      await page.evaluate(()=>{window.print=()=>{
        const rx=document.querySelector('.printing-prescription')
        document.title=rx?.textContent.includes('Example Medicine and strength') &&
          !rx.textContent.includes('Example assessment') ? 'Print requested' : 'Invalid print'
      }})
      await page.getByRole('button',{name:'Print prescription'}).click()
      await page.waitForFunction(()=>document.title==='Print requested')
      await page.getByRole('button',{name:'Add correction'}).click()
      await page.locator('textarea[name=note]').fill('Correction example')
      await page.getByRole('button',{name:'Confirm',exact:true}).click()
      await page.getByText('Correction example',{exact:true}).waitFor()
      await page.goto('/doctor/prescriptions')
      await page.getByText(/Example Medicine and strength/).waitFor()
      await page.goto('/doctor/schedule')
      await page.getByText(/15 min slots/).waitFor()
      await page.goto('/doctor/settings')
      await page.getByLabel('Default appointment view').selectOption('All')
      await page.getByRole('button',{name:'Save preferences'}).click()
      await page.getByText('Preferences saved.').waitFor()
      await page.goto('/doctor/leaves')
      await page.getByLabel('Start date').fill('2099-02-01')
      await page.getByLabel('End date').fill('2099-02-01')
      await page.getByLabel('Reason').fill('Example request')
      await page.getByRole('button',{name:'Request leave'}).click()
      await page.getByText('Pending',{exact:true}).waitFor()
    }))

    await t.test('admin approves leave',()=>run('admin',async page=>{
      await page.goto('/admin/leaves')
      await page.getByRole('button',{name:'Approve'}).click()
      await page.getByText('Approved',{exact:true}).waitFor()
    }))

    await t.test('lab completes the doctor order',()=>run('lab',async page=>{
      const [[order]]=await sql.query('SELECT testid FROM clinical_orders')
      await page.goto('/lab/results/new?testid='+order.testid)
      await page.locator('[name=performedby]').fill('Test staff')
      await page.locator('[name=reportdate]').fill('2099-01-05')
      await page.locator('[name=report]').setInputFiles({name:'clinical.pdf',mimeType:'application/pdf',buffer:Buffer.from('%PDF-1.4\nSynthetic\n%%EOF')})
      await page.getByRole('button',{name:'Save Result'}).click()
      await page.waitForURL('/lab/dashboard')
    }))

    await t.test('doctor reviews the authenticated result from notifications',()=>run('doctor',async page=>{
      await page.goto('/doctor/notifications')
      await page.getByText(/Result ready/).click()
      const download=page.waitForEvent('download')
      await page.getByRole('button',{name:'Download PDF'}).click()
      assert.match((await download).suggestedFilename(),/^report-\d+\.pdf$/)
      await page.getByRole('button',{name:'Mark reviewed'}).click()
      await page.getByText('Review recorded.').waitFor()
      await page.reload()
      await page.locator('tbody').getByText(/Reviewed/).waitFor()
      assert.equal(await page.getByRole('button',{name:'Mark reviewed'}).count(),0)
    }))

    for (const role of ['PHARMACY','HR','PATIENT','INSURANCE']) {
      await sql.query('INSERT INTO users(username,full_name,email,password_hash,user_type) VALUES (?,?,?,?,?)',
        [role,'Test '+role,role.toLowerCase()+'@example.invalid',hash,role])
    }
    await t.test('pharmacy catalog, receipt, count adjustment and low stock alert', () => run('pharmacy',async page => {
      await page.getByText('Active medicines',{exact:true}).waitFor()
      await page.goto('/pharmacy/medicines')
      await page.locator('[name=medicine_name]').fill('Example item')
      await page.getByRole('button',{name:'Save medicine'}).click()
      await page.getByText('Medicine saved.').waitFor()
      await page.goto('/pharmacy/stock')
      await page.locator('[name=medicine_id]').selectOption('1')
      await page.locator('[name=batch_number]').fill('Example batch')
      await page.locator('[name=expiry_date]').fill('2099-01-01')
      await page.locator('[name=quantity_total]').fill('12')
      await page.getByRole('button',{name:'Receive stock'}).click()
      await page.getByRole('button',{name:'Adjust',exact:true}).click()
      await page.locator('[name=quantity_delta]').fill('-3')
      await page.locator('[name=reason]').fill('Count correction')
      await page.getByRole('button',{name:'Record adjustment'}).click()
      await page.getByText('Count correction').waitFor()
      await page.goto('/pharmacy/alerts')
      await page.getByText('9 / 12').waitFor()
    }))
    const fillFields=async(page,fields)=>{
      for (const [name,value] of Object.entries(fields)) await page.locator('[name='+name+']').fill(value)
    }
    await t.test('receive an order and dispense a signed prescription into sales',()=>run('pharmacy',async page=>{
      await page.goto('/pharmacy/medicines')
      await page.locator('[name=medicine_name]').fill('Example Medicine and strength')
      await page.getByRole('button',{name:'Save medicine'}).click()
      await page.getByText('Medicine saved.').waitFor()
      await page.goto('/pharmacy/orders')
      await page.locator('[name=medicine_id]').selectOption('2')
      await fillFields(page,{supplier:'Sample supplier',quantity:'8',unit_cost:'2'})
      await page.getByRole('button',{name:'Place order'}).click()
      await page.getByRole('button',{name:'Receive',exact:true}).click()
      await fillFields(page,{batch_number:'ORDER-1',selling_price:'3.75',expiry_date:'2099-02-10'})
      await page.getByRole('button',{name:'Receive full order'}).click()
      await page.locator('tbody').getByText('Received',{exact:true}).waitFor()
      await page.goto('/pharmacy/prescriptions')
      await page.locator('[name=batch_id]').selectOption({index:1})
      assert.equal(await page.locator('[name=quantity]').inputValue(),'3')
      assert.equal(await page.locator('[name=quantity]').isEditable(),false)
      await page.locator('[name=method]').selectOption('Cash')
      await page.getByLabel(/I verified/).check()
      await page.getByRole('button',{name:'Dispense Rs. 11.25'}).click()
      await page.getByText(/sale and stock movement/).waitFor()
      await page.goto('/pharmacy/dispense')
      await page.getByText('ORDER-1',{exact:true}).waitFor()
      await page.goto('/pharmacy/sales')
      await page.locator('tbody').getByText('Rs. 11.25').waitFor()
      await page.goto('/pharmacy/stock')
      await page.getByText('5 / 8').waitFor()
    }))
    await t.test('lab manages supplies, service logs and prints a workload report',()=>run('lab',async page=>{
      await page.goto('/lab/stock')
      await fillFields(page,{item:'Test supply',unit:'box',lot:'LAB-1',expiry:'2099-02-01',quantity:'10',reorder_level:'7'})
      await page.getByRole('button',{name:'Receive lot'}).click()
      await page.getByRole('button',{name:'Adjust',exact:true}).click()
      await page.locator('[name=action]').selectOption('Used')
      await fillFields(page,{note:'Routine count',quantity:'3'})
      await page.getByRole('button',{name:'Record movement'}).click()
      await page.getByText('Used - Routine count').waitFor()
      await page.goto('/lab/equipment')
      await fillFields(page,{asset_tag:'ASSET-1',name:'Device',location:'Room A',service_due:'2099-01-01',note:'Initial setup'})
      await page.getByRole('button',{name:'Register asset'}).click()
      await page.getByRole('button',{name:'Update',exact:true}).click()
      await page.locator('[name=status]').selectOption('Maintenance')
      await page.locator('[name=note]').fill('Inspection')
      await page.getByRole('button',{name:'Save service update'}).click()
      await page.getByText('Inspection',{exact:true}).waitFor()
      await page.goto('/lab/reports')
      await fillFields(page,{from:'2000-01-01',to:'2099-12-01'})
      await page.getByRole('button',{name:'Apply dates'}).click()
      await page.locator('tbody').getByText('Example',{exact:true}).first().waitFor()
      await page.getByRole('button',{name:'Print report'}).click()
      await page.waitForFunction(()=>document.title==='Print requested')
    }))
    for (const role of ['lab','pharmacy']) await t.test(role+' reminders and settings',()=>run(role,async page=>{
      await page.goto('/'+role+'/notifications')
      await page.getByText(role==='lab'?'Test supply / LAB-1':'Example Medicine and strength / ORDER-1').waitFor()
      await page.getByRole('link',{name:'Notification preferences'}).click()
      await fillFields(page,{warning_days:'15'})
      await page.locator('[name=show_queue]').uncheck()
      await page.getByRole('button',{name:'Save preferences'}).click()
      await page.getByText('Notification preferences saved.').waitFor()
      await page.reload()
      assert.equal(await page.locator('[name=warning_days]').inputValue(),'15')
      assert.equal(await page.locator('[name=show_queue]').isChecked(),false)
    }))
    for (const [role,section] of [['hr','Active departments'],['insurance','Policies by expiry date'],
        ['patient','Upcoming appointments'],['doctor','Assigned patients and their next hospital visit'],['accountant','Recent invoices']]) {
      await t.test(role+' dashboard loads',()=>run(role,async page=>{
        await page.getByRole('heading',{name:section,exact:true}).waitFor()
      }))
    }

    await sql.query("INSERT INTO patient_access(user_id,user_type,patient_id) SELECT user_id,user_type,1 FROM users WHERE user_type='PATIENT'")
    await t.test('linked patient reviews a completed visit',()=>run('patient',async page=>{
      await page.locator('[name=rating]').selectOption('5')
      await page.locator('[name=feedback]').fill('Example feedback')
      await page.getByRole('button',{name:'Submit review'}).click()
      await page.getByText('Thank you for your feedback.').waitFor()
    }))
    await t.test('doctor sees submitted feedback',()=>run('doctor',async page=>{
      await page.goto('/doctor/reviews')
      await page.getByText('Example feedback').waitFor()
    }))

    await t.test('patient books, reschedules and cancels a visit',()=>run('patient',async page=>{
      await page.goto('/patient/appointments/new')
      await page.locator('fieldset select').first().selectOption('1')
      await page.locator('input[type=date]').fill('2099-01-12')
      await page.getByRole('button',{name:'09:00',exact:true}).click()
      await page.getByRole('button',{name:'Confirm booking'}).click()
      await page.getByRole('link',{name:'Reschedule'}).first().click()
      await page.getByRole('button',{name:'09:15',exact:true}).click()
      await page.getByRole('button',{name:'Save new time'}).click()
      const visit=page.locator('article').filter({hasText:/2099-01-12.*09:15/})
      await visit.getByRole('button',{name:'Cancel visit'}).click()
      await visit.getByText(/Cancelled/).waitFor()
    }))
    await t.test('patient reads signed records, prints prescription, downloads PDF and saves preferences',()=>run('patient',async page=>{
      await page.goto('/patient/records')
      await page.getByText('Example assessment',{exact:true}).waitFor()
      await page.goto('/patient/prescriptions')
      await page.getByText('Example Medicine and strength',{exact:true}).waitFor()
      await page.getByText('Supply 3 units',{exact:true}).waitFor()
      await page.getByRole('button',{name:'Print',exact:true}).first().click()
      await page.waitForFunction(()=>document.title==='Print requested')
      await page.goto('/patient/lab')
      const download=page.waitForEvent('download')
      await page.getByRole('button',{name:'Download PDF'}).first().click()
      assert.match((await download).suggestedFilename(),/^report-\d+\.pdf$/)
      await page.goto('/patient/settings')
      await page.getByLabel('Show upcoming visits in notifications').uncheck()
      await page.getByRole('button',{name:'Save preferences'}).click()
      await page.getByText('Preferences saved.').waitFor()
      await page.reload()
      assert.equal(await page.getByLabel('Show upcoming visits in notifications').isChecked(),false)
    }))
    const [bill]=await sql.query("INSERT INTO billing (invoice_number,patient_id,bill_date,total_amount,net_amount,deposit_amount) VALUES('PATIENT-ONE',1,CURDATE(),100,100,0)")
    await t.test('patient reports a transfer for accounting review',()=>run('patient',async page=>{
      await page.goto('/patient/payments')
      const invoice=page.locator('article').filter({hasText:'PATIENT-ONE'})
      await invoice.getByText('Report a bank transfer').click()
      await invoice.locator('input[name=amount]').fill('25')
      await invoice.locator('input[name=reference_code]').fill('DEMO-TEST-0001')
      await invoice.getByRole('button',{name:'Submit reference'}).click()
      await invoice.getByText(/DEMO-TEST-0001.*Pending/).waitFor()
      await invoice.getByText('Balance due Rs. 100.00').waitFor()
    }))
    await t.test('accounting confirms the transfer and sees the updated balance',()=>run('accountant',async page=>{
      await page.goto('/accountant/invoices/'+bill.insertId)
      await page.getByRole('button',{name:'Confirm receipt'}).click()
      await page.getByText('Balance due Rs. 75.00').waitFor()
    }))

    await t.test('request a recovery email and sign in with the new password',()=>run('hr',async page=>{
      await sql.query("UPDATE users SET email_verified=1 WHERE user_type='HR'")
      await page.locator('.profile-dropdown > a').first().click()
      await page.getByRole('button',{name:'Sign Out'}).click()
      await page.getByText('Forgot password?').click()
      await page.locator('input[name=email]').fill('hr@example.invalid')
      await page.getByRole('button',{name:'Send reset link'}).click()
      await page.getByText(/check your email/).waitFor()
      assert.equal(mailbox[0].to,'hr@example.invalid')
      await page.goto(mailbox[0].link)
      await page.locator('[name=password]').fill('new-example-password')
      await page.locator('[name=confirm]').fill('new-example-password')
      await page.getByRole('button',{name:'Update password'}).click()
      await page.getByText(/Password updated/).waitFor()
      await page.getByText('Back to sign in').click()
      await page.locator('input[type=email]').fill('hr@example.invalid')
      await page.locator('input[type=password]').fill('new-example-password')
      await page.locator('button[type=submit]').click()
      await page.waitForURL('/hr/dashboard')
    }))
  } finally {
    await browser?.close()
    await vite?.close()
    server.close()
    await pool?.promise().end()
  }
})

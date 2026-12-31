import test from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { once } from 'node:events'
import { createServer as httpServer } from 'node:http'
import { createServer as viteServer } from 'vite'
import { chromium } from 'playwright-core'

const api = createRequire(new URL('../../hospital_hms_api/package.json', import.meta.url))

test('Phase 1 in Chrome with an isolated API and MySQL', { timeout: 180000 }, async t => {
  const sql = await api('./test/mysql')(t)
  const password = 'example-test-password'
  const hash = await api('bcryptjs').hash(password + process.env.SECRET_KEY, 4)
  for (const role of ['ADMIN', 'RECEPTIONIST', 'LAB', 'ACCOUNTANT', 'DOCTOR']) {
    await sql.query('INSERT INTO users(username,full_name,email,password_hash,user_type) VALUES (?,?,?,?,?)',
      [role, 'Test ' + role, role.toLowerCase() + '@example.invalid', hash, role])
  }
  await sql.query(`
    INSERT INTO departments (department_name,department_code) VALUES ('General','GEN');
    INSERT INTO doctors (full_name,specialization,department_id) VALUES ('Doctor Example','General',1);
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
      await page.getByRole('button', {name:'Register Patient'}).click()
      await page.getByText('Second Example', {exact:true}).first().waitFor()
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
      await page.goto('/lab/results/new')
      await page.locator('.content select').first().selectOption('1')
      await page.locator('[name=performedby]').fill('Test technician')
      await page.locator('[name=reportdate]').fill('2099-01-05')
      await page.locator('[name=reportlink]').fill('https://example.invalid/demo')
      await page.getByRole('button', {name:'Save Result'}).click()
      await page.waitForURL('/lab/dashboard')
      await page.goto('/lab/results')
      await page.locator('tbody').getByText('Example test').first().waitFor()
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
      assert.equal((await sql.query('SELECT net_amount FROM billing'))[0][0].net_amount, '12.50')
    }))
  } finally {
    await browser?.close()
    await vite?.close()
    server.close()
    await pool?.promise().end()
  }
})

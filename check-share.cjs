// Run at the repository root with Node 22 and Git. Never print matched values.
const {execFileSync} = require('node:child_process')
const fs = require('node:fs')
const git = (...args) => execFileSync('git',args,{cwd:__dirname,encoding:'utf8',maxBuffer:64*1024*1024})
const paths = (...args) => git('ls-files','-z',...args,'--exclude-standard').split('\0').filter(Boolean)
const problems = new Set()
const api = 'HMS/hospital_hms_api/'
const client = 'HMS/hospital_hms/'
const protectedPaths = [
  '.env','.env.production.local','backup.sql','backup.sql.gz','db.sqlite','private.key','secret.pem',
  'uploads/users.csv','logs/app.log','reports/results.pdf','local.postman_environment.json',
  api+'.hms.local/app.env',api+'.hms.local/root.local',api+'.hms.local/data/mysql.ibd',
  api+'.hms.local/accounts.local',api+'demo-accounts.local',api+'.env',client+'.env',
  api+'src/uploads/user_bulk_uploads/HBIBulkUsers.xlsx',api+'scripts/export.sql'
]
const excluded = new Set(git('check-ignore','--no-index','--',...protectedPaths).trim().split(/\r?\n/))
for (const name of protectedPaths) if (!excluded.has(name)) problems.add('Missing ignore rule for '+name)
for (const name of paths('--cached','--ignored')) problems.add('Tracked despite ignore rule: '+name)

const rules = [
  ['private key', /-----BEGIN (?:[A-Z0-9 ]+ )?PRIVATE KEY-----/],
  ['access token', /\b(?:gh[pousr]_[A-Za-z0-9]{32,}|github_pat_[\w]{40,}|AKIA[A-Z0-9]{16}|sk_live_[A-Za-z0-9]{16,}|AIza[A-Za-z0-9_-]{35}|eyJ[\w-]{8,}\.eyJ[\w-]{8,}\.[\w-]{16,})/],
  ['connection credentials', /\b(?:mysql|postgres(?:ql)?|mongodb(?:\+srv)?|redis|https?):\/\/[^/\s:@]+:[^/\s@]+@/i],
  ['embedded secret', /\b(?:DB_PASSWORD|SMTP_PASSWORD|SECRET_KEY|ACCESS_TOKEN_SECRET|REFRESH_TOKEN_SECRET|api[_-]?key|client_secret|VITE_\w*(?:SECRET|PASSWORD|TOKEN))['"]?\s*[:=]\s*['"][^'"\r\n]{6,}['"]/i]
]
function scan(name, text) {
  const flag = reason=>problems.add(reason+' in '+name)
  for (const [label,re] of rules) if (re.test(text)) flag(label)
  if (name.endsWith('.env.example') && /^\s*(?:DB_(?:USER|PASSWORD|PASSWORD_FILE|NAME)|\w*(?:SECRET|SECRET_KEY|PASSWORD|TOKEN|API_KEY)|SMTP_(?:USER|FROM))\s*=[^\r\n]*\S[^\r\n]*$/im.test(text)) flag('nonempty private template field')
  if (name===api+'src/config/db.js' && /\bpassword\s*:\s*['"][^'"]+['"]/i.test(text)) flag('literal database password')
  if (name.endsWith('.postman_collection.json')) {
    const doc = JSON.parse(text)
    if (doc.variable.some(v=>/email|password|token|secret/i.test(v.key) && v.value)) flag('saved Postman credentials')
    if (doc.item.some(i=>i.request.header?.some(h=>/^authorization$/i.test(h.key) && h.value!=='Bearer {{accessToken}}'))) flag('literal Postman authorization')
    if (doc.item.some(i=>i.request.body?.raw?.includes('"password"') && !i.request.body.raw.includes('{{password}}'))) flag('literal Postman password')
  }
}
process.chdir(__dirname)
const files = paths('--cached','--others')
for (const name of files) {
  if (!fs.existsSync(name) || fs.lstatSync(name).isSymbolicLink()) { problems.add('Review deleted file or symlink: '+name); continue }
  const data = fs.readFileSync(name)
  if (!data.includes(0)) scan(name,data.toString('utf8'))
}
// Staged files can differ from the working copy, including partially staged edits.
for (const name of git('diff','--cached','--name-only','--diff-filter=ACMR','-z').split('\0').filter(Boolean)) {
  const contents = git('show',':'+name)
  if (!contents.includes('\0')) scan(name,contents)
}
if (problems.size) {
  for (const issue of problems) console.error(issue)
  process.exitCode = 1
} else {
  console.log('Checked '+files.length+' paths, staged changes and '+protectedPaths.length+' ignore cases. No matching issues.')
}

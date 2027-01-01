// Always create an isolated server. Never use the configured HMS database for tests.
const fs = require('node:fs');
const net = require('node:net');
const os = require('node:os');
const path = require('node:path');
const { execFileSync, spawn } = require('node:child_process');
const { once } = require('node:events');
const { randomBytes } = require('node:crypto');
const mysql = require('mysql2/promise');

module.exports = async function start(t, beforeSprint2) {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'hms-test-'));
  const data = path.join(temp, 'data');
  const args = ['--no-defaults', '--datadir=' + data, '--console'];
  const probe = net.createServer();
  probe.listen(0, '127.0.0.1');
  await once(probe, 'listening');
  const port = probe.address().port;
  probe.close();
  let child, setup;
  t.after(async () => {
    if (child && child.exitCode === null && !child.signalCode) {
      const done = once(child, 'exit');
      if (setup) await setup.query('SHUTDOWN').catch(() => child.kill());
      else child.kill();
      await done;
    }
    if (path.dirname(temp) === os.tmpdir() && path.basename(temp).startsWith('hms-test-')) {
      fs.rmSync(temp, { recursive: true, force: true, maxRetries: 5 });
    }
  });
  execFileSync('mysqld', [...args, '--initialize-insecure'], { windowsHide: true, stdio: 'pipe', timeout: 60000 });
  child = spawn('mysqld', [...args, '--bind-address=127.0.0.1', '--port=' + port, '--mysqlx=OFF', '--skip-log-bin'], { windowsHide: true });
  await new Promise((resolve, reject) => {
    let log = '';
    const timeout = setTimeout(() => reject(Error('Test database timed out')), 30000);
    child.stderr.on('data', chunk => {
      log += chunk;
      if (log.includes('ready for connections')) { clearTimeout(timeout); resolve(); }
    });
    child.once('error', reject);
    child.once('exit', () => { clearTimeout(timeout); reject(Error(log.slice(-800))); });
  });
  setup = await mysql.createConnection({ host:'127.0.0.1', port, user:'root', password:'', multipleStatements:true });
  setup.on('error', () => {});
  const [[instance]] = await setup.query('SELECT @@datadir AS dir');
  if (path.resolve(instance.dir) !== path.resolve(data)) {
    setup.destroy();
    setup = undefined;
    throw Error('Unexpected MySQL instance');
  }
  const password = randomBytes(20).toString('hex');
  await setup.query("ALTER USER CURRENT_USER() IDENTIFIED BY ?", [password]);
  Object.assign(process.env, {
    DB_HOST:'127.0.0.1', DB_PORT:String(port), DB_USER:'root', DB_PASSWORD:password, DB_PASSWORD_FILE:'', DB_NAME:'hms_test',
    NODE_ENV:'test', SECRET_KEY:'test', ACCESS_TOKEN_SECRET:randomBytes(32).toString('hex'),
    REFRESH_TOKEN_SECRET:randomBytes(32).toString('hex')
  });
  await setup.query('CREATE DATABASE hms_test; USE hms_test;');
  for (const script of ['core.sql','patient_access.sql','upgrade_phase1.sql','upgrade_phase1.sql']) {
    // Simulate an older installation before running the upgrade twice.
    if (script === 'upgrade_phase1.sql' && !setup.upgraded) {
      await setup.query('ALTER TABLE appointments DROP COLUMN appointment_type');
      setup.upgraded = true;
    }
    await setup.query(fs.readFileSync(path.join(__dirname, '../scripts', script), 'utf8'));
  }
  for (const script of ['migrate_billing.js','migrate_ot.js']) {
    execFileSync(process.execPath, [path.join(__dirname, '../scripts', script)], { windowsHide:true });
  }
  if (beforeSprint2) await beforeSprint2(setup);
  const upgrade = fs.readFileSync(path.join(__dirname, '../scripts/upgrade_sprint2.sql'), 'utf8');
  await setup.query(upgrade);
  await setup.query(upgrade);
  const clinical = fs.readFileSync(path.join(__dirname,'../scripts/upgrade_sprint3.sql'),'utf8');
  await setup.query(clinical);
  await setup.query(clinical);
  const portal = fs.readFileSync(path.join(__dirname,'../scripts/upgrade_sprint4.sql'),'utf8');
  await setup.query(portal);
  await setup.query(portal);
  const operations = fs.readFileSync(path.join(__dirname,'../scripts/upgrade_sprint5.sql'),'utf8');
  await setup.query(operations);
  await setup.query(operations);
  // Exercise cutover only on the verified, disposable instance. All subsequent
  // migration checks and app connections must use the replacement credential.
  const replacement = randomBytes(32).toString('hex');
  const file = path.join(temp, 'mysql-password');
  fs.writeFileSync(file, replacement + '\n', {mode:0o600});
  await setup.query("ALTER USER CURRENT_USER() IDENTIFIED BY ?", [replacement]);
  process.env.DB_PASSWORD_FILE = file;
  process.env.DB_PASSWORD = '';
  execFileSync(process.execPath, [path.join(__dirname, '../scripts/check_schema.js')], { windowsHide:true });
  return setup;
};

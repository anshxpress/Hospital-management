// Persistent, loopback-only workstation database. Never read the installed .env.
const fs = require('node:fs');
const path = require('node:path');
const net = require('node:net');
const { randomBytes } = require('node:crypto');
const { spawn, execFileSync } = require('node:child_process');
const { once } = require('node:events');
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
const checkSchema = require('./check_schema');
const api = path.resolve(__dirname, '..');
const ui = path.resolve(api, '../hospital_hms');
const home = path.join(api,'.hms.local');
const data = path.join(home,'data');
const config = path.join(home,'app.env');
const host = '127.0.0.1', port = 3317, database = 'hms_local';
const credentials = path.join(home,'accounts.local');
const roles = ['admin','doctor','patient','receptionist','accountant','pharmacy','lab','hr','insurance'];
const secret = () => randomBytes(32).toString('hex');
const write = (file, value) => fs.writeFileSync(file,value,{mode:0o600,flag:'wx'});
const args = ['--no-defaults','--datadir='+data,'--console'];
const children = [];
let server, stopping = false;

function launch(command, options, cwd) {
  const child = spawn(command,options,{cwd,windowsHide:true,stdio:['ignore','inherit','inherit']});
  children.push(child);
  child.once('exit',()=>{ if (!stopping) stop(1); });
  return child;
}

async function stop(code) {
  if (stopping) return;
  stopping = true;
  process.exitCode = code;
  for (const child of children) if (child.exitCode===null) child.kill();
  if (server && server.exitCode===null && !server.signalCode) {
    try {
      const root = await connect('root',fs.readFileSync(path.join(home,'root.local'),'utf8'));
      await root.query('SHUTDOWN');
      root.destroy();
    } catch { server.kill(); }
  }
}

async function connect(user,password) {
  const conn = await mysql.createConnection({host,port,user,password,multipleStatements:user==='root'});
  const [[instance]] = await conn.query('SELECT @@datadir AS dir');
  if (path.resolve(instance.dir)!==path.resolve(data)) {
    conn.destroy();
    throw Error('Unexpected MySQL data directory');
  }
  return conn;
}

async function install(root) {
  console.log("Installing the local schema and accounts...");
  const app = {
    DB_HOST:host,DB_PORT:String(port),DB_USER:'hms_app',DB_NAME:database,DB_PASSWORD:secret(),
    DB_PASSWORD_FILE:'',SECRET_KEY:randomBytes(16).toString('hex'),SECRET_SALT:'12',
    ACCESS_TOKEN_SECRET:secret(),REFRESH_TOKEN_SECRET:secret(),
    NODE_ENV:'development',PORT:'4000',FRONTEND_ORIGINS:'http://localhost:5173,http://127.0.0.1:5173',
    SMTP_HOST:'',RECOVERY_ORIGIN:''
  };
  await root.query('CREATE DATABASE hms_local CHARACTER SET utf8mb4; USE hms_local');
  const run = name=>root.query(fs.readFileSync(path.join(__dirname,name+'.sql'),'utf8'));
  for (const name of ['core','patient_access','upgrade_phase1']) await run(name);
  for (const name of ['migrate_billing','migrate_ot']) {
    execFileSync(process.execPath,[path.join(__dirname,name+'.js')],{cwd:api,windowsHide:true,
      env:{...process.env,...app,NODE_ENV:'test',DB_USER:'root',DB_PASSWORD:fs.readFileSync(path.join(home,'root.local'),'utf8')}});
  }
  for (const name of ['upgrade_sprint2','upgrade_sprint3','upgrade_sprint4','upgrade_sprint5']) await run(name);
  const accounts = roles.map(role=>({role,email:role+'@hms.test',password:randomBytes(15).toString('base64url')}));
  write(credentials,JSON.stringify(accounts,null,2)+'\n');
  for (const {role,email,password} of accounts) {
    const hash = await bcrypt.hash(password+app.SECRET_KEY,Number(app.SECRET_SALT));
    await root.query('INSERT INTO users(username,full_name,email,user_type,password_hash) VALUES (?,?,?,?,?)',
      [role,'Local '+role,email,role.toUpperCase(),hash]);
  }
  await root.query("CREATE USER 'hms_app'@'127.0.0.1' IDENTIFIED BY ?",[app.DB_PASSWORD]);
  await root.query("GRANT SELECT, INSERT, UPDATE, DELETE ON hms_local.* TO 'hms_app'@'127.0.0.1'");
  await verify(app);
  write(config,Object.entries(app).map(([k,v])=>k+'='+v).join('\n')+'\n');
}

async function verify(app) {
  const conn = await connect('hms_app',app.DB_PASSWORD);
  try {
    await conn.query('USE hms_local');
    const problems = await checkSchema(conn);
    if (problems.length) throw Error('Schema check failed. '+problems.join(', '));
    const [[{total}]] = await conn.query('SELECT COUNT(*) AS total FROM users WHERE isactive=1');
    console.log('Local schema verified. Active accounts:',total);
  } finally { await conn.end(); }
}

async function verifyExisting() {
  if (process.argv.includes('--upgrade-sprint5')) {
    const root = await connect('root',fs.readFileSync(path.join(home,'root.local'),'utf8'));
    try {
      await root.query('USE hms_local');
      await root.query(fs.readFileSync(path.join(__dirname,'upgrade_sprint5.sql'),'utf8'));
    } finally { await root.end(); }
  }
  await verify(require('dotenv').parse(fs.readFileSync(config)));
}

async function startDatabase() {
  const fresh = !fs.existsSync(home);
  const init = path.join(home,'first-run.sql');
  if (fresh) {
    fs.mkdirSync(home,{mode:0o700});
    if (process.platform==='win32') {
      const sid = execFileSync('whoami',['/user','/fo','csv','/nh'],{encoding:'utf8',windowsHide:true}).match(/S-1-[0-9-]+/)[0];
      execFileSync('icacls',[home,'/inheritance:r','/grant:r','*'+sid+':(OI)(CI)F'],{windowsHide:true});
    }
    console.log("Creating a private MySQL data directory...");
    const password = secret();
    write(path.join(home,'root.local'),password);
    write(init,"ALTER USER 'root'@'localhost' IDENTIFIED BY '"+password+"';\n");
    execFileSync('mysqld',[...args,'--initialize-insecure','--innodb-flush-log-at-trx-commit=2'],{windowsHide:true,timeout:600000,stdio:'pipe'});
  } else if (!fs.existsSync(config) || !fs.existsSync(path.join(data,'auto.cnf'))) {
    throw Error('Incomplete local installation. Existing files were preserved.');
  }
  console.log("Starting MySQL on loopback...");
  server = spawn('mysqld',[...args,'--port='+port,'--bind-address='+host,'--mysqlx=OFF',
    '--skip-log-bin','--local-infile=OFF',...(fresh?['--init-file='+init]:[])],
    {windowsHide:true,stdio:['ignore','ignore','pipe']});
  await new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>reject(Error('MySQL startup timed out')),180000);
    let log='';
    server.stderr.on('data',chunk=>{
      log=(log+chunk).slice(-4096);
      if (log.includes('ready for connections')) {clearTimeout(timer);resolve();}
    });
    server.once('error',reject);
    server.once('exit',()=>{clearTimeout(timer);reject(Error('MySQL stopped during startup'));});
  });
  server.once('exit',()=>{if(!stopping) stop(1);});
  if (fresh) {
    const root = await connect('root',fs.readFileSync(path.join(home,'root.local'),'utf8'));
    try { await install(root); } finally { await root.end(); }
    fs.unlinkSync(init);
  } else {
    await verifyExisting();
  }
}

function listening(port,host) {
  return new Promise(resolve=>{
    const socket=net.createConnection({host,port});
    socket.once('connect',()=>{socket.destroy();resolve(true);});
    socket.once('error',()=>resolve(false));
  });
}

async function main() {
  if (await listening(port,host)) {
    if (!fs.existsSync(config)) throw Error('Port 3317 is occupied. No database changes made.');
    await verifyExisting();
  } else await startDatabase();
  console.log('Persistent MySQL available on 127.0.0.1:3317. Initial accounts in '+credentials);
  if (process.argv.includes('--db-only')) return;
  if (!await listening(4000,host)) launch(process.execPath,['app.js'],api);
  if (!await listening(5173,'::1') && !await listening(5173,host)) {
    launch(process.execPath,['node_modules/vite/bin/vite.js','--host','localhost','--port','5173','--strictPort'],ui);
  }
  console.log('Open http://localhost:5173/login once both servers are ready. Keep this window open.');
}
process.once('SIGINT',()=>stop(0));
process.once('SIGTERM',()=>stop(0));
main().catch(error=>{
  console.error('Local HMS startup failed.',error.code || (error.constructor===Error ? error.message.split('\n')[0] : error.name));
  stop(1);
});

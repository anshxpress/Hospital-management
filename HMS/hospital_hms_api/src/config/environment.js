const fs = require('node:fs');
const path = require('node:path');
const dotenv = require('dotenv');
const api = path.resolve(__dirname,'../..');
const local = path.join(api,'.hms.local');

// Tests and the disposable demo set their own private connection before importing the API.
const workstation = process.env.NODE_ENV !== 'test' && fs.existsSync(local);
if (workstation) {
  const settings = dotenv.parse(fs.readFileSync(path.join(local,'app.env')));
  if (settings.DB_HOST !== '127.0.0.1' || settings.DB_PORT !== '3317' ||
      settings.DB_USER !== 'hms_app' || settings.DB_NAME !== 'hms_local' ||
      !settings.DB_PASSWORD || settings.DB_PASSWORD_FILE !== '' ||
      !settings.SECRET_KEY || !settings.ACCESS_TOKEN_SECRET || !settings.REFRESH_TOKEN_SECRET) {
    throw Error('Invalid local HMS configuration');
  }
  Object.assign(process.env,settings);
} else if (process.env.NODE_ENV !== 'test') {
  dotenv.config({path:path.join(api,'.env')});
}
module.exports = {workstation};

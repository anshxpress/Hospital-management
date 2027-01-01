const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const { workstation } = require('./src/config/environment');
const verifyJWT = require('./src/middlwares/verifyJWT');
const auth = require('./src/controllers/authController');
const app = express();
app.disable('x-powered-by');

const origins = (process.env.FRONTEND_ORIGINS || 'http://localhost:5173').split(',').map(s => s.trim());
app.use(cors({ origin: origins, credentials: true }));
app.use((req, res, next) => {
  res.set('Cache-Control', 'no-store');
  if (req.get('origin') && !origins.includes(req.get('origin'))) {
    return res.status(403).json({ success: false, message: 'Origin not allowed' });
  }
  // Keep driver errors and query details out of legacy route responses.
  const json = res.json.bind(res);
  res.json = body => {
    if (res.statusCode >= 400) {
      const message = res.statusCode >= 500 ? 'Internal server error' :
        body instanceof Error || body?.sql || body?.sqlMessage ? 'Invalid request' : body?.message || 'Request failed';
      return json({ success: false, status: res.statusCode, message });
    }
    // Opt in during migration so existing clients can continue to read direct lists.
    if (req.get('X-HMS-Envelope') === '1') {
      const result = { success:true, status:res.statusCode, data:body };
      if (body && typeof body === 'object' && Object.hasOwn(body,'data')) result.data = body.data;
      if (body?.message) result.message = body.message;
      if (body?.pagination) result.pagination = body.pagination;
      return json(result);
    }
    return json(body);
  };
  next();
});
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use((req, res, next) => {
  if (Array.isArray(req.body) || Object.entries(req.body).some(([key, value]) =>
    value && typeof value === 'object' && !['items', 'awards', 'certifications'].includes(key))) {
    return res.status(400).json({ message: 'Invalid request fields' });
  }
  next();
});
app.use(cookieParser());
app.get('/', (_req, res) => res.json(workstation ? { success: true, workspace: 'local' } : { success: true }));
app.use(['/auth', '/api/auth'], require('./src/routes/authRoutes'));
app.post(['/users/login', '/users/user-login'], auth.login);
app.use(verifyJWT);
app.use('/api/portal',require('./src/routes/patientPortal'));
app.use('/api/clinical',require('./src/routes/clinical'));
app.get('/api/dashboard', require('./src/controllers/dashboard'));

function mount(paths, name, read = [], write = []) {
  const router = require('./src/routes/' + name);
  app.use(paths, (req, res, next) => {
    const role = req.user.user_type;
    const allowed = ['GET', 'HEAD'].includes(req.method) ? read : write;
    if (role === 'ADMIN' || allowed.includes(role)) return next();
    res.status(403).json({ message: 'Access denied' });
  }, router);
}

const reception = ['RECEPTIONIST'];
const directory = ['RECEPTIONIST', 'ACCOUNTANT'];
const pharmacy = ['PHARMACY','PHARMACIST'];
mount('/api/pharmacy','pharmacy',pharmacy,pharmacy);
mount(['/api/medicines','/medicines'], 'medicines', pharmacy, pharmacy);
mount('/profile', 'userdetails');
mount('/users', 'users');
mount('/cities', 'cities', reception);
mount('/notice', 'notice');
mount('/complaints', 'complaints');
mount('/testimonial', 'testimonial');
mount('/settings', 'settings', ['ACCOUNTANT']);
mount(['/api/admindoctors', '/api/doctors'], 'admindoctors', directory);
mount('/api/patients', 'patientRoutes', [...directory, 'DOCTOR', 'PATIENT', 'USER', 'INSURANCE'], reception);
mount('/patients', 'patients', ['RECEPTIONIST', 'DOCTOR', 'INSURANCE'], reception);
mount('/api/appointments', 'appointmentRoutes', reception, reception);
mount('/api/billing', 'billingRoutes', ['ACCOUNTANT'], ['ACCOUNTANT']);
mount('/contacts', 'contacts');
mount(['/labtest', '/api/lab'], 'labTest', ['LAB'], ['LAB']);
mount('/api/ipd', 'ipdRoutes');
mount('/insurance', 'insurance', ['INSURANCE', 'DOCTOR'], ['INSURANCE', 'DOCTOR']);
mount('/api/departments', 'departmentRoutes', ['HR']);
mount('/api/schedules', 'doctorSchedules', reception, ['DOCTOR']);
mount(['/ots', '/api/ots'], 'otRoutes');
mount(['/ot-equipments', '/api/ot-equipments'], 'otEquipmentRoutes');

app.use((_req, res) => res.status(404).json({ message: 'Route not found' }));
app.use(require('./src/middlwares/errorHandler'));

if (require.main === module) {
  const required = ['DB_HOST', 'DB_USER', 'DB_NAME', 'SECRET_KEY', 'ACCESS_TOKEN_SECRET', 'REFRESH_TOKEN_SECRET'];
  const missing = required.filter(key => !process.env[key]);
  if (missing.length) throw new Error('Missing environment variables ' + missing.join(', '));
  const port = Number(process.env.PORT || 4000);
  app.listen(port, workstation ? '127.0.0.1' : undefined, () => console.log('HMS API listening on port', port));
}
module.exports = app;

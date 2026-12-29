const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const cookieParser = require('cookie-parser');
const authRoutes = require('./auth/auth.routes');

require('dotenv').config();

const tenantRoutes = require('./routes/tenant')
const unitRoutes = require('./routes/units')
const rentBillRoutes = require('./routes/rentBills')
const waterBillRoutes = require('./routes/waterBills')
const maintenanceRoutes = require('./routes/maintenance')
const paymentsRouter = require('./routes/payments')
const leasesRouter = require('./routes/leases')
const remindersRouter = require('./routes/reminders')
const dashboardRoutes = require('./routes/dashboard')
const testRoutes = require('./routes/test')
const paymentPolicyRoutes = require('./routes/paymentPolicyRoutes')
const waterServiceRoutes = require('./routes/waterServiceRoutes')
const adminConfigRoutes = require('./routes/adminConfigRoutes')
const userRoutes = require('./routes/userRoutes')
const auditRoutes = require('./routes/auditRoutes')
const darajaRoutes = require('./routes/darajaRoutes')

const app = express();
app.use(
  cors({
    origin: 'http://192.168.100.21:5173',

    credentials: true,
  })
);
app.use(bodyParser.json());
app.use(express.json());

app.use(cookieParser());

app.set('trust proxy', 1);

app.use('/auth', authRoutes);
app.use('/api/tenants', tenantRoutes); 
app.use('/api/units', unitRoutes);
app.use('/api/rentbills', rentBillRoutes);
app.use('/api/waterbills', waterBillRoutes);
app.use('/api/maintenance', maintenanceRoutes);
app.use('/api/payments', paymentsRouter);
app.use('/api/leases', leasesRouter);
app.use('/api/reminders', remindersRouter);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/tests', testRoutes);
app.use('/api/payment-policy', paymentPolicyRoutes);
app.use('/api/water-service', waterServiceRoutes);
app.use('/admin/config', adminConfigRoutes);
app.use('/api/users', userRoutes);
app.use('/api', auditRoutes);
app.use((req, res, next) => {
    console.log('\n--- INCOMING HTTP REQUEST ---')
    console.log('Time:', new Date().toISOString())
    console.log('Method:', req.method)
    console.log('URL:', req.originalUrl)
    console.log('IP:', req.ip)

    next()
});

app.use('/api/daraja', darajaRoutes);

module.exports = app;

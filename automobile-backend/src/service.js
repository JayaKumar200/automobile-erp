require('dotenv').config();

const http = require('http');
const dns = require('dns');

dns.setServers(['8.8.8.8', '1.1.1.1']);

const express = require('express');
const cors = require('cors');

const { connectDB } = require('./config/db');
const { initSocketServer } = require('./socket/socketServer');
const authRouter = require('./router/auth.router');
const jobCardRouter = require('./router/jobCard.router');
const workshopRouter = require('./router/workshop.router');
const vehicleSaleRouter = require('./router/vehicleSale.router');
const notificationRouter = require('./router/notification.router');
const stockRequestRouter = require('./router/stockRequest.router');
const attendanceRouter = require('./router/attendance.router');
const userRouter = require('./router/user.router');
const settingsRouter = require('./router/settings.router');
const roleRouter = require('./router/role.router');
const customerRouter = require('./router/customer.router');
const vehicleRouter = require('./router/vehicle.router');
const inventoryRouter = require('./router/inventory.router');
const invoiceRouter = require('./router/invoice.router');
const appointmentRouter = require('./router/appointment.router');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(
  cors({
    origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
    credentials: true,
  }),
);

app.use(express.json({ limit: '10mb' }));

app.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Automobile ERP Auth Service is running.',
  });
});

app.use('/api/auth', authRouter);
app.use('/api/job-cards', jobCardRouter);
app.use('/api/workshop', workshopRouter);
app.use('/api/vehicle-sales', vehicleSaleRouter);
app.use('/api/notifications', notificationRouter);
app.use('/api/stock-requests', stockRequestRouter);
app.use('/api/attendance', attendanceRouter);
app.use('/api/users', userRouter);
app.use('/api/settings', settingsRouter);
app.use('/api/roles', roleRouter);
app.use('/api/customers', customerRouter);
app.use('/api/vehicles', vehicleRouter);
app.use('/api/inventory', inventoryRouter);
app.use('/api/invoices', invoiceRouter);
app.use('/api/appointments', appointmentRouter);

const httpServer = http.createServer(app);
initSocketServer(httpServer);

async function startServer() {
  try {
    await connectDB();

    httpServer.listen(PORT, () => {
      console.log(`Auth & Socket.IO server is running on port ${PORT}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

if (require.main === module) {
  startServer();
}

module.exports = { app, httpServer, startServer };

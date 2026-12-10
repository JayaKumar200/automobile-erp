
require('dotenv').config();

const dns = require('dns');

dns.setServers(['8.8.8.8', '1.1.1.1']);

const express = require('express');
const cors = require('cors');

const { connectDB } = require('./config/db');
const authRouter = require('./router/auth.router');
const jobCardRouter = require('./router/jobCard.router');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(
  cors({
    origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
    credentials: true,
  }),
);

app.use(express.json());

app.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Automobile ERP Auth Service is running.',
  });
});

app.use('/api/auth', authRouter);
app.use('/api/job-cards', jobCardRouter);

async function startServer() {
  try {
    await connectDB();

    app.listen(PORT, () => {
      console.log(`Auth server is running on port ${PORT}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

if (require.main === module) {
  startServer();
}

module.exports = { app, startServer };

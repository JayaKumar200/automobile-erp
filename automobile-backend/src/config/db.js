const dns = require('node:dns');
const mongoose = require('mongoose');

async function connectDB() {
  const mongoUri =
    process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/automobile_erp';

  // Ensure Node's c-ares SRV resolver works reliably for mongodb+srv on Windows
  if (mongoUri.startsWith('mongodb+srv://')) {
    dns.setServers(['8.8.8.8', '1.1.1.1']);
  }

  await mongoose.connect(mongoUri);
  console.log('MongoDB connected successfully');
}

module.exports = { connectDB };

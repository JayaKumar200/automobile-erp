require('dotenv').config();
const mongoose = require('mongoose');
const { connectDB } = require('./config/db');
const User = require('./model/user.model');

async function seedSuperAdmin() {
  const email = (process.env.SUPERADMIN_EMAIL || '').trim().toLowerCase();
  const password = process.env.SUPERADMIN_PASSWORD || '';
  const name = (process.env.SUPERADMIN_NAME || 'Super Admin').trim();

  if (!email || !password) {
    console.error(
      'Missing SUPERADMIN_EMAIL or SUPERADMIN_PASSWORD environment variables.',
    );
    process.exit(1);
  }

  await connectDB();

  let user = await User.findOne({ email }).select('+password');
  if (user) {
    user.name = name;
    user.role = 'Super Admin';
    user.status = 'Active';
    user.password = password;
    await user.save();
    console.log(`Updated Super Admin in DB: ${user.email} (${user._id})`);
  } else {
    user = await User.create({
      name,
      email,
      password,
      role: 'Super Admin',
      branch: 'Pune — Baner Hub',
      status: 'Active',
    });
    console.log(`Created Super Admin in DB: ${user.email} (${user._id})`);
  }

  const verified = await user.comparePassword(password);
  console.log(`Password hash verification: ${verified}`);

  await mongoose.disconnect();
}

seedSuperAdmin().catch(async (error) => {
  console.error('Failed to seed Super Admin:', error.message);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});

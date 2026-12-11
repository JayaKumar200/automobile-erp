const mongoose = require('mongoose');

const settingsSchema = new mongoose.Schema(
  {
    singletonKey: {
      type: String,
      default: 'default',
      unique: true,
    },
    organizationName: { type: String, default: 'Automobile ERP', trim: true },
    tagline: { type: String, default: 'Operations Suite', trim: true },
    logoUrl: { type: String, default: null },
    profileImageUrl: { type: String, default: null },
    officeName: { type: String, default: '', trim: true },
    gstin: { type: String, default: '', trim: true },
    phone: { type: String, default: '', trim: true },
    email: { type: String, default: '', trim: true },
    address: { type: String, default: '', trim: true },
    city: { type: String, default: '', trim: true },
    state: { type: String, default: '', trim: true },
    country: { type: String, default: 'India', trim: true },
    pincode: { type: String, default: '', trim: true },
    bankName: { type: String, default: '', trim: true },
    accountHolderName: { type: String, default: '', trim: true },
    accountNumber: { type: String, default: '', trim: true },
    ifscCode: { type: String, default: '', trim: true },
    bankBranch: { type: String, default: '', trim: true },
    accountType: {
      type: String,
      enum: ['Current', 'Savings', 'Overdraft'],
      default: 'Current',
    },
    upiId: { type: String, default: '', trim: true },
  },
  { timestamps: true },
);

const OfficeSettings = mongoose.model('OfficeSettings', settingsSchema);

module.exports = OfficeSettings;

const mongoose = require('mongoose');

const customerSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    status: {
      type: String,
      enum: ['Active', 'VIP', 'Inactive'],
      default: 'Active',
    },
    leadStatus: {
      type: String,
      enum: ['Follow Up', 'Converted', 'Cancelled'],
      default: 'Follow Up',
    },
    mobile: { type: String, required: true, trim: true },
    alternateMobile: { type: String, default: '', trim: true },
    email: { type: String, required: true, trim: true, lowercase: true },
    gstin: { type: String, default: '', trim: true },
    gender: {
      type: String,
      enum: ['Male', 'Female', 'Other'],
      default: 'Male',
    },
    address: { type: String, required: true, trim: true },
    city: { type: String, required: true, trim: true },
    country: { type: String, required: true, trim: true },
    pincode: { type: String, required: true, trim: true },
    billingAddress: { type: String, required: true, trim: true },
    billingCity: { type: String, required: true, trim: true },
    billingCountry: { type: String, required: true, trim: true },
    billingPincode: { type: String, required: true, trim: true },
    vehiclesCount: { type: Number, default: 1 },
    lastVisit: { type: String, default: 'Today', trim: true },
  },
  { timestamps: true },
);

const Customer = mongoose.model('Customer', customerSchema);

module.exports = Customer;

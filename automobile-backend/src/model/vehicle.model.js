const mongoose = require('mongoose');

const serviceStageSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    label: { type: String, required: true },
    completed: { type: Boolean, default: false },
    active: { type: Boolean, default: false },
  },
  { _id: false },
);

const inspectionCheckpointSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    label: { type: String, required: true },
    status: {
      type: String,
      enum: ['Passed', 'Attention', 'Pending'],
      default: 'Pending',
    },
  },
  { _id: false },
);

const timelineEntrySchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    jobCardNo: { type: String, default: '' },
    title: { type: String, required: true },
    date: { type: String, default: '' },
    summary: { type: String, default: '' },
    state: { type: String, enum: ['active', 'completed'], default: 'active' },
  },
  { _id: false },
);

const vehicleSchema = new mongoose.Schema(
  {
    regNo: { type: String, required: true, trim: true, uppercase: true },
    model: { type: String, required: true, trim: true },
    year: { type: Number, required: true },
    fuelType: {
      type: String,
      enum: ['Diesel', 'Petrol', 'EV / Hybrid', 'CNG'],
      default: 'Petrol',
    },
    transmission: {
      type: String,
      enum: ['Automatic', 'Manual'],
      default: 'Manual',
    },
    engineSpec: { type: String, default: '', trim: true },
    ownerName: { type: String, required: true, trim: true },
    ownerPhone: { type: String, required: true, trim: true },
    ownerEmail: { type: String, default: '', lowercase: true, trim: true },
    billingAddress: { type: String, default: '', trim: true },
    billingCity: { type: String, default: '', trim: true },
    billingCountry: { type: String, default: '', trim: true },
    billingPincode: { type: String, default: '', trim: true },
    customerGstin: { type: String, default: '', uppercase: true, trim: true },
    vin: { type: String, default: '', trim: true },
    engineNumber: { type: String, default: '', trim: true },
    odometerKm: { type: Number, default: 0 },
    insuranceProvider: { type: String, default: '', trim: true },
    insuranceStatus: {
      type: String,
      enum: ['Valid', 'Expiring in 30d', 'Expired'],
      default: 'Valid',
    },
    insuranceBadgeText: { type: String, default: '', trim: true },
    insuranceExpiryLabel: { type: String, default: '', trim: true },
    rcVerified: { type: Boolean, default: false },
    nextServiceKm: { type: Number, default: 10000 },
    imageUrl: { type: String, default: '' },
    serviceStatus: {
      type: String,
      enum: ['In Service', 'Inspection', 'Ready', 'Active'],
      default: 'Active',
    },
    serviceStages: { type: [serviceStageSchema], default: [] },
    inspectionChecklist: { type: [inspectionCheckpointSchema], default: [] },
    timeline: { type: [timelineEntrySchema], default: [] },
  },
  { timestamps: true },
);

const Vehicle = mongoose.model('Vehicle', vehicleSchema);

module.exports = Vehicle;

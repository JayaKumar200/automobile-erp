const mongoose = require('mongoose');

const BAY_TYPES = [
  'General Service',
  'Express Service',
  'Wheel Alignment',
  'EV & Hybrid',
  'Mechanical & Brakes',
  'Body & Paint',
  'Washing & Detailing',
];

const BAY_STATUSES = ['Active', 'Maintenance', 'Inactive'];

const TECHNICIAN_SPECIALIZATIONS = [
  'General Service',
  'Engine & Transmission',
  'Electrical & Diagnostics',
  'EV & Hybrid',
  'Brakes & Suspension',
  'AC & Cooling',
  'Wheel Alignment',
  'Body & Paint',
];

const TECHNICIAN_STATUSES = ['Available', 'Busy', 'Off Duty', 'Inactive'];

const serviceBaySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    bayType: {
      type: String,
      enum: BAY_TYPES,
      default: 'General Service',
    },
    branchName: {
      type: String,
      default: '',
      trim: true,
    },
    status: {
      type: String,
      enum: BAY_STATUSES,
      default: 'Active',
    },
    notes: {
      type: String,
      default: '',
      trim: true,
    },
  },
  {
    timestamps: true,
  },
);

serviceBaySchema.index({ name: 1, branchName: 1 }, { unique: true });

const technicianSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    employeeCode: {
      type: String,
      default: '',
      uppercase: true,
      trim: true,
    },
    phone: {
      type: String,
      default: '',
      trim: true,
    },
    specialization: {
      type: String,
      enum: TECHNICIAN_SPECIALIZATIONS,
      default: 'General Service',
    },
    branchName: {
      type: String,
      default: '',
      trim: true,
    },
    status: {
      type: String,
      enum: TECHNICIAN_STATUSES,
      default: 'Available',
    },
  },
  {
    timestamps: true,
  },
);

const ServiceBay = mongoose.model('ServiceBay', serviceBaySchema);
const Technician = mongoose.model('Technician', technicianSchema);

module.exports = {
  ServiceBay,
  Technician,
  BAY_TYPES,
  BAY_STATUSES,
  TECHNICIAN_SPECIALIZATIONS,
  TECHNICIAN_STATUSES,
};

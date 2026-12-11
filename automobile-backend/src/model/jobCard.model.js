const mongoose = require('mongoose');

const JOB_CARD_STATUSES = [
  'Pending Approval',
  'In Service',
  'Parts Waiting',
  'Quality Check',
  'Ready for Delivery',
  'Completed',
  'Cancelled',
];

const JOB_CARD_PRIORITIES = ['Normal', 'Urgent', 'Express'];

const FUEL_LEVELS = ['Empty', '25%', '50%', '75%', 'Full'];

const jobCardTaskSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    category: {
      type: String,
      enum: ['Labour', 'Spare Part', 'Inspection'],
      default: 'Labour',
    },
    partId: {
      type: String,
      default: '',
      trim: true,
    },
    quantity: {
      type: Number,
      default: 1,
      min: 1,
    },
    unitCost: {
      type: Number,
      default: 0,
      min: 0,
    },
    completed: {
      type: Boolean,
      default: false,
    },
  },
  { _id: true },
);

const jobCardSchema = new mongoose.Schema(
  {
    jobCardNumber: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    customerId: {
      type: String,
      default: '',
      trim: true,
    },
    customerName: {
      type: String,
      required: true,
      trim: true,
    },
    customerPhone: {
      type: String,
      required: true,
      trim: true,
    },
    customerEmail: {
      type: String,
      default: '',
      lowercase: true,
      trim: true,
    },
    billingAddress: { type: String, default: '', trim: true },
    billingCity: { type: String, default: '', trim: true },
    billingCountry: { type: String, default: '', trim: true },
    billingPincode: { type: String, default: '', trim: true },
    customerGstin: { type: String, default: '', uppercase: true, trim: true },
    vehicleId: {
      type: String,
      default: '',
      trim: true,
    },
    vehicleRegNo: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
    },
    vehicleModel: {
      type: String,
      required: true,
      trim: true,
    },
    fuelType: {
      type: String,
      enum: ['Diesel', 'Petrol', 'EV / Hybrid', 'CNG'],
      default: 'Petrol',
    },
    odometerKm: {
      type: Number,
      default: 0,
      min: 0,
    },
    fuelLevel: {
      type: String,
      enum: FUEL_LEVELS,
      default: '50%',
    },
    branchName: {
      type: String,
      required: true,
      trim: true,
    },
    serviceBay: {
      type: String,
      default: '',
      trim: true,
    },
    assignedTechnician: {
      type: String,
      default: '',
      trim: true,
    },
    serviceAdvisor: {
      type: String,
      default: '',
      trim: true,
    },
    priority: {
      type: String,
      enum: JOB_CARD_PRIORITIES,
      default: 'Normal',
    },
    status: {
      type: String,
      enum: JOB_CARD_STATUSES,
      default: 'Pending Approval',
    },
    checkInDate: {
      type: String,
      required: true,
      trim: true,
    },
    promisedDeliveryDate: {
      type: String,
      default: '',
      trim: true,
    },
    complaints: {
      type: String,
      required: true,
      trim: true,
    },
    advisorNotes: {
      type: String,
      default: '',
      trim: true,
    },
    tasks: {
      type: [jobCardTaskSchema],
      default: [],
    },
    estimatedCost: {
      type: Number,
      default: 0,
      min: 0,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  {
    timestamps: true,
  },
);

jobCardSchema.index({ status: 1, priority: 1, createdAt: -1 });

const JobCard = mongoose.model('JobCard', jobCardSchema);

module.exports = {
  JobCard,
  JOB_CARD_STATUSES,
  JOB_CARD_PRIORITIES,
  FUEL_LEVELS,
};

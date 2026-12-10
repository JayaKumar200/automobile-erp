const mongoose = require('mongoose');

const SALE_STAGES = [
  'Enquiry',
  'Test Drive',
  'Booked',
  'Finance / RTO',
  'PDI Ready',
  'Delivered',
  'Cancelled',
];

const FINANCE_TYPES = [
  'Cash / Self',
  'Bank Loan',
  'Corporate Lease',
  'Exchange + Loan',
];

const SALE_PAYMENT_STATUSES = [
  'Unpaid',
  'Booking Paid',
  'Partially Paid',
  'Paid in Full',
];

const vehicleSaleSchema = new mongoose.Schema(
  {
    dealNumber: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    saleDate: {
      type: String,
      required: true,
      trim: true,
    },
    expectedDeliveryDate: {
      type: String,
      default: '',
      trim: true,
    },
    branchName: {
      type: String,
      required: true,
      trim: true,
    },
    salesExecutive: {
      type: String,
      default: '',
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
      trim: true,
    },
    vehicleMake: {
      type: String,
      required: true,
      trim: true,
    },
    vehicleModel: {
      type: String,
      required: true,
      trim: true,
    },
    variant: {
      type: String,
      default: '',
      trim: true,
    },
    color: {
      type: String,
      default: '',
      trim: true,
    },
    fuelType: {
      type: String,
      enum: ['Petrol', 'Diesel', 'EV / Hybrid', 'CNG'],
      default: 'Petrol',
    },
    transmission: {
      type: String,
      enum: ['Automatic', 'Manual'],
      default: 'Manual',
    },
    vin: {
      type: String,
      default: '',
      uppercase: true,
      trim: true,
    },
    engineNumber: {
      type: String,
      default: '',
      uppercase: true,
      trim: true,
    },
    exShowroomPrice: {
      type: Number,
      required: true,
      min: 0,
    },
    rtoAndRoadTax: {
      type: Number,
      default: 0,
      min: 0,
    },
    insuranceAmount: {
      type: Number,
      default: 0,
      min: 0,
    },
    accessoriesAmount: {
      type: Number,
      default: 0,
      min: 0,
    },
    discountAmount: {
      type: Number,
      default: 0,
      min: 0,
    },
    onRoadPrice: {
      type: Number,
      default: 0,
      min: 0,
    },
    bookingAmountPaid: {
      type: Number,
      default: 0,
      min: 0,
    },
    financeType: {
      type: String,
      enum: FINANCE_TYPES,
      default: 'Cash / Self',
    },
    financierName: {
      type: String,
      default: '',
      trim: true,
    },
    saleStage: {
      type: String,
      enum: SALE_STAGES,
      default: 'Enquiry',
    },
    paymentStatus: {
      type: String,
      enum: SALE_PAYMENT_STATUSES,
      default: 'Unpaid',
    },
    pdiCompleted: {
      type: Boolean,
      default: false,
    },
    rtoRegistered: {
      type: Boolean,
      default: false,
    },
    notes: {
      type: String,
      default: '',
      trim: true,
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

vehicleSaleSchema.index({ saleStage: 1, createdAt: -1 });

const VehicleSale = mongoose.model('VehicleSale', vehicleSaleSchema);

module.exports = {
  VehicleSale,
  SALE_STAGES,
  FINANCE_TYPES,
  SALE_PAYMENT_STATUSES,
};

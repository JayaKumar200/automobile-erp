const mongoose = require('mongoose');

const STOCK_REQUEST_STATUSES = [
  'Pending',
  'Approved',
  'Rejected',
  'Transferred',
];

const INCOMING_CONFIRMATION_STATUSES = [
  'Pending Confirmation',
  'Confirmed',
  'Cancelled',
];

const stockRequestSchema = new mongoose.Schema(
  {
    requestCode: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    requestedBy: {
      type: String,
      required: true,
      trim: true,
    },
    requestedByEmail: {
      type: String,
      default: '',
      trim: true,
    },
    targetBranch: {
      type: String,
      required: true,
      trim: true,
    },
    partId: {
      type: String,
      default: '',
      trim: true,
    },
    partName: {
      type: String,
      required: true,
      trim: true,
    },
    barcode: {
      type: String,
      default: '',
      trim: true,
    },
    requestedQty: {
      type: Number,
      required: true,
      min: 1,
    },
    priority: {
      type: String,
      enum: ['Urgent', 'Standard'],
      default: 'Standard',
    },
    reason: {
      type: String,
      default: '',
      trim: true,
    },
    requestedAt: {
      type: String,
      required: true,
      trim: true,
    },
    status: {
      type: String,
      enum: STOCK_REQUEST_STATUSES,
      default: 'Pending',
    },
    incomingStatus: {
      type: String,
      enum: INCOMING_CONFIRMATION_STATUSES,
      default: 'Pending Confirmation',
    },
    approvedBy: {
      type: String,
      default: '',
      trim: true,
    },
    confirmedBy: {
      type: String,
      default: '',
      trim: true,
    },
    actionNote: {
      type: String,
      default: '',
      trim: true,
    },
    actionAt: {
      type: String,
      default: '',
      trim: true,
    },
  },
  {
    timestamps: true,
  },
);

stockRequestSchema.index({ status: 1, incomingStatus: 1, createdAt: -1 });

const StockRequest = mongoose.model('StockRequest', stockRequestSchema);

module.exports = {
  StockRequest,
  STOCK_REQUEST_STATUSES,
  INCOMING_CONFIRMATION_STATUSES,
};

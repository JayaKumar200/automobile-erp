const mongoose = require('mongoose');

const stockTransferSchema = new mongoose.Schema(
  {
    transferCode: { type: String, default: '', trim: true },
    transferredAt: { type: String, required: true, trim: true },
    partId: { type: String, required: true, trim: true },
    partName: { type: String, required: true, trim: true },
    barcode: { type: String, default: '', trim: true },
    quantity: { type: Number, required: true },
    targetManager: { type: String, required: true, trim: true },
    targetManagerEmail: { type: String, default: '', trim: true, lowercase: true },
    dispatchedBy: { type: String, default: '', trim: true },
    targetBranch: { type: String, required: true, trim: true },
    requestId: { type: String, default: '' },
    note: { type: String, default: '', trim: true },
    status: {
      type: String,
      enum: ['Dispatched', 'In Transit', 'Received', 'Rejected'],
      default: 'Dispatched',
    },
    managerDecision: {
      type: String,
      enum: ['Pending', 'Accepted', 'Rejected'],
      default: 'Pending',
    },
    decidedBy: { type: String, default: '', trim: true },
    decidedAt: { type: String, default: '', trim: true },
    decisionNote: { type: String, default: '', trim: true },
  },
  { timestamps: true },
);

const StockTransfer = mongoose.model('StockTransfer', stockTransferSchema);

module.exports = StockTransfer;

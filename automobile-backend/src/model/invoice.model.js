const mongoose = require('mongoose');

const invoiceLineItemSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    serviceName: { type: String, required: true },
    quantity: { type: Number, required: true },
    unitPrice: { type: Number, required: true },
    discountPct: { type: Number, default: 0 },
    gstPct: { type: Number, default: 18 },
  },
  { _id: false },
);

const invoiceSchema = new mongoose.Schema(
  {
    invoiceNumber: { type: String, required: true, unique: true, trim: true },
    sourceRef: { type: String, default: '', trim: true },
    invoiceType: {
      type: String,
      enum: [
        'Service Invoice',
        'Spare Parts Sale',
        'Vehicle Sale',
        'AMC / Insurance',
      ],
      default: 'Service Invoice',
    },
    invoiceDate: { type: String, required: true, trim: true },
    branchName: { type: String, default: '', trim: true },
    customerId: { type: String, default: '', trim: true },
    customerName: { type: String, required: true, trim: true },
    customerEmail: { type: String, default: '', trim: true },
    customerGstin: { type: String, default: '', trim: true },
    billingAddress: { type: String, default: '', trim: true },
    vehicleNumber: { type: String, default: '', trim: true },
    vehicleBrand: { type: String, default: '', trim: true },
    vehicleModel: { type: String, default: '', trim: true },
    items: { type: [invoiceLineItemSchema], default: [] },
    subtotal: { type: Number, default: 0 },
    discountAmount: { type: Number, default: 0 },
    gstAmount: { type: Number, default: 0 },
    totalAmount: { type: Number, default: 0 },
    paymentStatus: {
      type: String,
      enum: ['Paid', 'Partial', 'Pending', 'Draft'],
      default: 'Pending',
    },
    paymentMethod: {
      type: String,
      enum: ['UPI', 'Card', 'Bank Transfer', 'Cash', 'Cheque'],
      default: 'UPI',
    },
    paidAmount: { type: Number, default: 0 },
  },
  { timestamps: true },
);

const Invoice = mongoose.model('Invoice', invoiceSchema);

module.exports = Invoice;

const mongoose = require('mongoose');

const sparePartSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    sku: { type: String, required: true, trim: true },
    barcode: { type: String, required: true, trim: true },
    category: {
      type: String,
      enum: [
        'Braking System',
        'Engine Service',
        'Filters & Fluids',
        'EV Thermal',
        'Suspension',
        'Electrical',
      ],
      default: 'Engine Service',
    },
    brand: { type: String, default: '', trim: true },
    binLocation: { type: String, default: '', trim: true },
    availableCount: { type: Number, default: 0 },
    minCount: { type: Number, default: 5 },
    maxCount: { type: Number, default: 50 },
    purchasingPrice: { type: Number, default: 0 },
    sellingPrice: { type: Number, default: 0 },
    lastUpdated: { type: String, default: '' },
  },
  { timestamps: true },
);

const SparePart = mongoose.model('SparePart', sparePartSchema);

module.exports = SparePart;

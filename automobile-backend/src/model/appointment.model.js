const mongoose = require('mongoose');

const appointmentSchema = new mongoose.Schema(
  {
    appointmentCode: { type: String, required: true, unique: true, trim: true },
    customerId: { type: String, default: '', trim: true },
    customerName: { type: String, required: true, trim: true },
    customerPhone: { type: String, required: true, trim: true },
    customerEmail: { type: String, default: '', trim: true },
    city: { type: String, default: '', trim: true },
    vehicleRegNo: { type: String, default: '', trim: true, uppercase: true },
    vehicleModel: { type: String, default: '', trim: true },
    branchName: { type: String, default: '', trim: true },
    appointmentDate: { type: String, required: true, trim: true },
    timeSlot: { type: String, required: true, trim: true },
    serviceType: { type: String, required: true, trim: true },
    notes: { type: String, default: '', trim: true },
    bookedBy: { type: String, default: '', trim: true },
    status: {
      type: String,
      enum: ['Scheduled', 'Completed', 'Converted', 'Cancelled'],
      default: 'Scheduled',
    },
  },
  { timestamps: true },
);

const Appointment = mongoose.model('Appointment', appointmentSchema);

module.exports = Appointment;

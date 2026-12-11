function formatAppointment(doc) {
  return {
    id: doc._id ? doc._id.toString() : doc.id || '',
    appointmentCode: doc.appointmentCode,
    customerId: doc.customerId || '',
    customerName: doc.customerName,
    customerPhone: doc.customerPhone,
    customerEmail: doc.customerEmail || '',
    city: doc.city || '',
    vehicleRegNo: doc.vehicleRegNo || '',
    vehicleModel: doc.vehicleModel || '',
    branchName: doc.branchName || '',
    appointmentDate: doc.appointmentDate,
    timeSlot: doc.timeSlot,
    serviceType: doc.serviceType,
    notes: doc.notes || '',
    bookedBy: doc.bookedBy || '',
    status: doc.status || 'Scheduled',
    createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : '',
  };
}

function sendAppointmentsList(res, appointments) {
  return res.status(200).json({
    success: true,
    data: {
      appointments: appointments.map(formatAppointment),
    },
  });
}

function sendAppointmentSuccess(
  res,
  statusCode,
  message,
  appointment,
  updatedCustomer = null,
) {
  return res.status(statusCode).json({
    success: true,
    message,
    data: {
      appointment: formatAppointment(appointment),
      ...(updatedCustomer ? { updatedCustomer } : {}),
    },
  });
}

function sendAppointmentDeleted(res, id) {
  return res.status(200).json({
    success: true,
    message: 'Appointment deleted successfully.',
    data: { id },
  });
}

function sendError(res, statusCode, message) {
  return res.status(statusCode).json({
    success: false,
    message,
  });
}

module.exports = {
  formatAppointment,
  sendAppointmentsList,
  sendAppointmentSuccess,
  sendAppointmentDeleted,
  sendError,
};

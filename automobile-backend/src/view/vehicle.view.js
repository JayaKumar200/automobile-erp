function formatVehicle(doc) {
  return {
    id: doc._id ? doc._id.toString() : doc.id || '',
    regNo: doc.regNo,
    model: doc.model,
    year: Number(doc.year),
    fuelType: doc.fuelType || 'Petrol',
    transmission: doc.transmission || 'Manual',
    engineSpec: doc.engineSpec || '',
    ownerName: doc.ownerName,
    ownerPhone: doc.ownerPhone,
    ownerEmail: doc.ownerEmail || '',
    billingAddress: doc.billingAddress || '',
    billingCity: doc.billingCity || '',
    billingCountry: doc.billingCountry || '',
    billingPincode: doc.billingPincode || '',
    customerGstin: doc.customerGstin || '',
    vin: doc.vin || '',
    engineNumber: doc.engineNumber || '',
    odometerKm: Number(doc.odometerKm ?? 0),
    insuranceProvider: doc.insuranceProvider || '',
    insuranceStatus: doc.insuranceStatus || 'Valid',
    insuranceBadgeText: doc.insuranceBadgeText || '',
    insuranceExpiryLabel: doc.insuranceExpiryLabel || '',
    rcVerified: Boolean(doc.rcVerified),
    nextServiceKm: Number(doc.nextServiceKm ?? 10000),
    imageUrl: doc.imageUrl || undefined,
    serviceStatus: doc.serviceStatus || 'Active',
    serviceStages: Array.isArray(doc.serviceStages) ? doc.serviceStages : [],
    inspectionChecklist: Array.isArray(doc.inspectionChecklist)
      ? doc.inspectionChecklist
      : [],
    timeline: Array.isArray(doc.timeline) ? doc.timeline : [],
  };
}

function sendVehiclesList(res, vehicles) {
  return res.status(200).json({
    success: true,
    data: {
      vehicles: vehicles.map(formatVehicle),
    },
  });
}

function sendVehicleSuccess(res, statusCode, message, vehicle) {
  return res.status(statusCode).json({
    success: true,
    message,
    data: {
      vehicle: formatVehicle(vehicle),
    },
  });
}

function sendVehicleDeleted(res, id) {
  return res.status(200).json({
    success: true,
    message: 'Vehicle removed successfully.',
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
  formatVehicle,
  sendVehiclesList,
  sendVehicleSuccess,
  sendVehicleDeleted,
  sendError,
};

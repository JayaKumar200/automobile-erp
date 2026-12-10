function formatVehicleSale(doc) {
  return {
    id: doc._id ? doc._id.toString() : '',
    dealNumber: doc.dealNumber,
    saleDate: doc.saleDate,
    expectedDeliveryDate: doc.expectedDeliveryDate || '',
    branchName: doc.branchName,
    salesExecutive: doc.salesExecutive || '',
    customerId: doc.customerId || '',
    customerName: doc.customerName,
    customerPhone: doc.customerPhone,
    customerEmail: doc.customerEmail || '',
    vehicleMake: doc.vehicleMake,
    vehicleModel: doc.vehicleModel,
    variant: doc.variant || '',
    color: doc.color || '',
    fuelType: doc.fuelType,
    transmission: doc.transmission,
    vin: doc.vin || '',
    engineNumber: doc.engineNumber || '',
    exShowroomPrice: Number(doc.exShowroomPrice) || 0,
    rtoAndRoadTax: Number(doc.rtoAndRoadTax) || 0,
    insuranceAmount: Number(doc.insuranceAmount) || 0,
    accessoriesAmount: Number(doc.accessoriesAmount) || 0,
    discountAmount: Number(doc.discountAmount) || 0,
    onRoadPrice: Number(doc.onRoadPrice) || 0,
    bookingAmountPaid: Number(doc.bookingAmountPaid) || 0,
    financeType: doc.financeType,
    financierName: doc.financierName || '',
    saleStage: doc.saleStage,
    paymentStatus: doc.paymentStatus,
    pdiCompleted: Boolean(doc.pdiCompleted),
    rtoRegistered: Boolean(doc.rtoRegistered),
    notes: doc.notes || '',
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

function sendVehicleSaleList(res, { vehicleSales, total, page, limit }) {
  return res.status(200).json({
    success: true,
    data: {
      vehicleSales: vehicleSales.map(formatVehicleSale),
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    },
  });
}

function sendVehicleSale(res, statusCode, message, vehicleSale) {
  return res.status(statusCode).json({
    success: true,
    message,
    data: {
      vehicleSale: formatVehicleSale(vehicleSale),
    },
  });
}

function sendNextDealNumber(res, dealNumber) {
  return res.status(200).json({
    success: true,
    data: { dealNumber },
  });
}

function sendVehicleSaleDeleted(res, id) {
  return res.status(200).json({
    success: true,
    message: 'Vehicle sale record deleted successfully.',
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
  formatVehicleSale,
  sendVehicleSaleList,
  sendVehicleSale,
  sendNextDealNumber,
  sendVehicleSaleDeleted,
  sendError,
};

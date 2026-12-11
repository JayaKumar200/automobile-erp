function formatTask(task) {
  return {
    id: task._id ? task._id.toString() : '',
    title: task.title,
    category: task.category,
    partId: task.partId || '',
    quantity: Number(task.quantity) || 1,
    unitCost: Number(task.unitCost) || 0,
    completed: Boolean(task.completed),
  };
}

function formatJobCard(jobCard) {
  return {
    id: jobCard._id ? jobCard._id.toString() : '',
    jobCardNumber: jobCard.jobCardNumber,
    customerId: jobCard.customerId || '',
    customerName: jobCard.customerName,
    customerPhone: jobCard.customerPhone,
    customerEmail: jobCard.customerEmail || '',
    billingAddress: jobCard.billingAddress || '',
    billingCity: jobCard.billingCity || '',
    billingCountry: jobCard.billingCountry || '',
    billingPincode: jobCard.billingPincode || '',
    customerGstin: jobCard.customerGstin || '',
    vehicleId: jobCard.vehicleId || '',
    vehicleRegNo: jobCard.vehicleRegNo,
    vehicleModel: jobCard.vehicleModel,
    fuelType: jobCard.fuelType,
    odometerKm: Number(jobCard.odometerKm) || 0,
    fuelLevel: jobCard.fuelLevel,
    branchName: jobCard.branchName,
    serviceBay: jobCard.serviceBay || '',
    assignedTechnician: jobCard.assignedTechnician || '',
    serviceAdvisor: jobCard.serviceAdvisor || '',
    priority: jobCard.priority,
    status: jobCard.status,
    checkInDate: jobCard.checkInDate,
    promisedDeliveryDate: jobCard.promisedDeliveryDate || '',
    complaints: jobCard.complaints,
    advisorNotes: jobCard.advisorNotes || '',
    tasks: Array.isArray(jobCard.tasks) ? jobCard.tasks.map(formatTask) : [],
    estimatedCost: Number(jobCard.estimatedCost) || 0,
    createdAt: jobCard.createdAt,
    updatedAt: jobCard.updatedAt,
  };
}

function sendJobCardList(res, { jobCards, total, page, limit, summary }) {
  return res.status(200).json({
    success: true,
    data: {
      jobCards: jobCards.map(formatJobCard),
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
      summary,
    },
  });
}

function sendJobCard(res, statusCode, message, jobCard) {
  return res.status(statusCode).json({
    success: true,
    message,
    data: {
      jobCard: formatJobCard(jobCard),
    },
  });
}

function sendNextNumber(res, nextNumber) {
  return res.status(200).json({
    success: true,
    data: {
      jobCardNumber: nextNumber,
    },
  });
}

function sendJobCardDeleted(res, id) {
  return res.status(200).json({
    success: true,
    message: 'Job card deleted successfully.',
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
  formatJobCard,
  sendJobCardList,
  sendJobCard,
  sendNextNumber,
  sendJobCardDeleted,
  sendError,
};

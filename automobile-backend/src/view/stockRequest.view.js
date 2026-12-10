function formatStockRequest(doc) {
  return {
    id: doc._id ? doc._id.toString() : '',
    requestCode: doc.requestCode,
    requestedBy: doc.requestedBy,
    requestedByEmail: doc.requestedByEmail || '',
    targetBranch: doc.targetBranch,
    partId: doc.partId || '',
    partName: doc.partName,
    barcode: doc.barcode || '',
    requestedQty: Number(doc.requestedQty) || 1,
    priority: doc.priority,
    reason: doc.reason || '',
    requestedAt: doc.requestedAt,
    status: doc.status,
    incomingStatus: doc.incomingStatus || 'Pending Confirmation',
    approvedBy: doc.approvedBy || '',
    confirmedBy: doc.confirmedBy || '',
    actionNote: doc.actionNote || '',
    actionAt: doc.actionAt || '',
    createdAt: doc.createdAt,
  };
}

function sendStockRequestList(res, requests) {
  return res.status(200).json({
    success: true,
    data: {
      stockRequests: requests.map(formatStockRequest),
    },
  });
}

function sendStockRequest(res, statusCode, message, request) {
  return res.status(statusCode).json({
    success: true,
    message,
    data: {
      stockRequest: formatStockRequest(request),
    },
  });
}

function sendError(res, statusCode, message) {
  return res.status(statusCode).json({
    success: false,
    message,
  });
}

module.exports = {
  formatStockRequest,
  sendStockRequestList,
  sendStockRequest,
  sendError,
};

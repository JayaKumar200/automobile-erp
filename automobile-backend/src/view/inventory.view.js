function formatPart(doc) {
  return {
    id: doc._id ? doc._id.toString() : doc.id || '',
    name: doc.name,
    sku: doc.sku,
    barcode: doc.barcode,
    category: doc.category || 'Engine Service',
    brand: doc.brand || '',
    binLocation: doc.binLocation || '',
    availableCount: Number(doc.availableCount ?? 0),
    minCount: Number(doc.minCount ?? 0),
    maxCount: Number(doc.maxCount ?? 0),
    purchasingPrice: Number(doc.purchasingPrice ?? 0),
    sellingPrice: Number(doc.sellingPrice ?? 0),
    lastUpdated: doc.lastUpdated || '',
  };
}

function formatTransfer(doc) {
  return {
    id: doc._id ? doc._id.toString() : doc.id || '',
    transferredAt: doc.transferredAt,
    partId: doc.partId,
    partName: doc.partName,
    barcode: doc.barcode || '',
    quantity: Number(doc.quantity ?? 0),
    targetManager: doc.targetManager,
    targetManagerEmail: doc.targetManagerEmail || '',
    dispatchedBy: doc.dispatchedBy || '',
    targetBranch: doc.targetBranch,
    ...(doc.requestId ? { requestId: doc.requestId } : {}),
    note: doc.note || '',
    status: doc.status || 'Dispatched',
    managerDecision: doc.managerDecision || 'Pending',
    decidedBy: doc.decidedBy || '',
    decidedAt: doc.decidedAt || '',
    decisionNote: doc.decisionNote || '',
  };
}

function sendPartsList(res, parts) {
  return res.status(200).json({
    success: true,
    data: {
      parts: parts.map(formatPart),
    },
  });
}

function sendPartSuccess(res, statusCode, message, part) {
  return res.status(statusCode).json({
    success: true,
    message,
    data: {
      part: formatPart(part),
    },
  });
}

function sendTransfersList(res, transfers) {
  return res.status(200).json({
    success: true,
    data: {
      transfers: transfers.map(formatTransfer),
    },
  });
}

function sendTransferSuccess(res, statusCode, message, { transfer, part }) {
  return res.status(statusCode).json({
    success: true,
    message,
    data: {
      transfer: formatTransfer(transfer),
      ...(part ? { part: formatPart(part) } : {}),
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
  formatPart,
  formatTransfer,
  sendPartsList,
  sendPartSuccess,
  sendTransfersList,
  sendTransferSuccess,
  sendError,
};

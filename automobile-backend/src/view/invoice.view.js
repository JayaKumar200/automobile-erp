function formatInvoice(doc) {
  return {
    id: doc._id ? doc._id.toString() : doc.id || '',
    invoiceNumber: doc.invoiceNumber,
    ...(doc.sourceRef ? { sourceRef: doc.sourceRef } : {}),
    invoiceType: doc.invoiceType || 'Service Invoice',
    invoiceDate: doc.invoiceDate,
    branchName: doc.branchName || '',
    customerId: doc.customerId || '',
    customerName: doc.customerName,
    customerEmail: doc.customerEmail || '',
    customerGstin: doc.customerGstin || '',
    billingAddress: doc.billingAddress || '',
    vehicleNumber: doc.vehicleNumber || '',
    vehicleBrand: doc.vehicleBrand || '',
    vehicleModel: doc.vehicleModel || '',
    items: Array.isArray(doc.items) ? doc.items : [],
    subtotal: Number(doc.subtotal ?? 0),
    discountAmount: Number(doc.discountAmount ?? 0),
    gstAmount: Number(doc.gstAmount ?? 0),
    totalAmount: Number(doc.totalAmount ?? 0),
    paymentStatus: doc.paymentStatus || 'Pending',
    paymentMethod: doc.paymentMethod || 'UPI',
    paidAmount: Number(doc.paidAmount ?? 0),
  };
}

function sendInvoicesList(res, invoices) {
  return res.status(200).json({
    success: true,
    data: {
      invoices: invoices.map(formatInvoice),
    },
  });
}

function sendInvoiceSuccess(res, statusCode, message, invoice) {
  return res.status(statusCode).json({
    success: true,
    message,
    data: {
      invoice: formatInvoice(invoice),
    },
  });
}

function sendInvoiceDeleted(res, id) {
  return res.status(200).json({
    success: true,
    message: 'Invoice deleted successfully.',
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
  formatInvoice,
  sendInvoicesList,
  sendInvoiceSuccess,
  sendInvoiceDeleted,
  sendError,
};

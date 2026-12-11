function formatCustomer(doc) {
  return {
    id: doc._id ? doc._id.toString() : doc.id || '',
    name: doc.name,
    status: doc.status || 'Active',
    leadStatus: doc.leadStatus || 'Follow Up',
    mobile: doc.mobile,
    alternateMobile: doc.alternateMobile || '',
    email: doc.email,
    gstin: doc.gstin || '',
    gender: doc.gender || 'Male',
    address: doc.address,
    city: doc.city,
    country: doc.country,
    pincode: doc.pincode,
    billingAddress: doc.billingAddress,
    billingCity: doc.billingCity,
    billingCountry: doc.billingCountry,
    billingPincode: doc.billingPincode,
    vehiclesCount: Number(doc.vehiclesCount ?? 1),
    lastVisit: doc.lastVisit || 'Today',
  };
}

function sendCustomersList(res, customers) {
  return res.status(200).json({
    success: true,
    data: {
      customers: customers.map(formatCustomer),
    },
  });
}

function sendCustomerSuccess(res, statusCode, message, customer) {
  return res.status(statusCode).json({
    success: true,
    message,
    data: {
      customer: formatCustomer(customer),
    },
  });
}

function sendCustomerDeleted(res, id) {
  return res.status(200).json({
    success: true,
    message: 'Customer deleted successfully.',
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
  formatCustomer,
  sendCustomersList,
  sendCustomerSuccess,
  sendCustomerDeleted,
  sendError,
};

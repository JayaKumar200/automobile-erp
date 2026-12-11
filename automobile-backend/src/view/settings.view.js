function formatSettings(doc) {
  return {
    organizationName: doc.organizationName || 'Automobile ERP',
    tagline: doc.tagline || 'Operations Suite',
    logoUrl: doc.logoUrl ?? null,
    profileImageUrl: doc.profileImageUrl ?? null,
    officeName: doc.officeName || '',
    gstin: doc.gstin || '',
    phone: doc.phone || '',
    email: doc.email || '',
    address: doc.address || '',
    city: doc.city || '',
    state: doc.state || '',
    country: doc.country || 'India',
    pincode: doc.pincode || '',
    bankName: doc.bankName || '',
    accountHolderName: doc.accountHolderName || '',
    accountNumber: doc.accountNumber || '',
    ifscCode: doc.ifscCode || '',
    bankBranch: doc.bankBranch || '',
    accountType: doc.accountType || 'Current',
    upiId: doc.upiId || '',
  };
}

function sendSettings(res, settingsDoc, message) {
  return res.status(200).json({
    success: true,
    ...(message ? { message } : {}),
    data: {
      settings: formatSettings(settingsDoc),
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
  formatSettings,
  sendSettings,
  sendError,
};

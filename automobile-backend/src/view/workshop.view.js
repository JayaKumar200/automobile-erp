function formatBay(bay) {
  return {
    id: bay._id ? bay._id.toString() : '',
    name: bay.name,
    bayType: bay.bayType,
    branchName: bay.branchName || '',
    status: bay.status,
    notes: bay.notes || '',
    createdAt: bay.createdAt,
    updatedAt: bay.updatedAt,
  };
}

function formatTechnician(tech) {
  return {
    id: tech._id ? tech._id.toString() : '',
    name: tech.name,
    employeeCode: tech.employeeCode || '',
    phone: tech.phone || '',
    specialization: tech.specialization,
    branchName: tech.branchName || '',
    status: tech.status,
    createdAt: tech.createdAt,
    updatedAt: tech.updatedAt,
  };
}

function sendWorkshopOverview(res, { bays, technicians }) {
  return res.status(200).json({
    success: true,
    data: {
      bays: bays.map(formatBay),
      technicians: technicians.map(formatTechnician),
    },
  });
}

function sendBay(res, statusCode, message, bay) {
  return res.status(statusCode).json({
    success: true,
    message,
    data: {
      bay: formatBay(bay),
    },
  });
}

function sendBayDeleted(res, id) {
  return res.status(200).json({
    success: true,
    message: 'Service bay removed successfully.',
    data: { id },
  });
}

function sendTechnician(res, statusCode, message, technician) {
  return res.status(statusCode).json({
    success: true,
    message,
    data: {
      technician: formatTechnician(technician),
    },
  });
}

function sendTechnicianDeleted(res, id) {
  return res.status(200).json({
    success: true,
    message: 'Technician removed successfully.',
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
  sendWorkshopOverview,
  sendBay,
  sendBayDeleted,
  sendTechnician,
  sendTechnicianDeleted,
  sendError,
};

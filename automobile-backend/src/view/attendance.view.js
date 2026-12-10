function formatAttendanceRecord(doc) {
  return {
    id: doc._id ? doc._id.toString() : '',
    staffKey: doc.staffKey,
    userEmail: doc.userEmail || '',
    userName: doc.userName,
    userRole: doc.userRole || 'Staff',
    branchName: doc.branchName || '',
    date: doc.date,
    status: doc.status,
    checkInTime: doc.checkInTime || '',
    checkOutTime: doc.checkOutTime || '',
    notes: doc.notes || '',
    markedBy: doc.markedBy || '',
    createdAt: doc.createdAt,
  };
}

function formatLeaveRequest(doc) {
  return {
    id: doc._id ? doc._id.toString() : '',
    leaveCode: doc.leaveCode,
    staffKey: doc.staffKey,
    userEmail: doc.userEmail || '',
    userName: doc.userName,
    userRole: doc.userRole || 'Staff',
    branchName: doc.branchName || '',
    leaveType: doc.leaveType,
    fromDate: doc.fromDate,
    toDate: doc.toDate,
    daysCount: Number(doc.daysCount) || 1,
    reason: doc.reason,
    status: doc.status,
    reviewedBy: doc.reviewedBy || '',
    reviewNote: doc.reviewNote || '',
    reviewedAt: doc.reviewedAt || '',
    createdAt: doc.createdAt,
  };
}

function sendOverview(res, { records, leaves, userSummaries }) {
  return res.status(200).json({
    success: true,
    data: {
      records: records.map(formatAttendanceRecord),
      leaves: leaves.map(formatLeaveRequest),
      userSummaries,
    },
  });
}

function sendRecord(res, statusCode, message, record) {
  return res.status(statusCode).json({
    success: true,
    message,
    data: {
      record: formatAttendanceRecord(record),
    },
  });
}

function sendLeave(res, statusCode, message, leave) {
  return res.status(statusCode).json({
    success: true,
    message,
    data: {
      leave: formatLeaveRequest(leave),
    },
  });
}

function sendDeleted(res, id) {
  return res.status(200).json({
    success: true,
    message: 'Attendance entry deleted.',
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
  formatAttendanceRecord,
  formatLeaveRequest,
  sendOverview,
  sendRecord,
  sendLeave,
  sendDeleted,
  sendError,
};

function formatUserRecord(user) {
  return {
    id: user._id ? user._id.toString() : '',
    name: user.name,
    email: user.email,
    mobile: user.mobile || '',
    role: user.role,
    branch: user.branch,
    status: user.status,
    allowedModules: Array.isArray(user.allowedModules)
      ? user.allowedModules
      : [],
    createdAt: user.createdAt ? new Date(user.createdAt).toISOString() : '',
    updatedAt: user.updatedAt ? new Date(user.updatedAt).toISOString() : '',
  };
}

function sendUsersList(res, users) {
  return res.status(200).json({
    success: true,
    data: {
      users: users.map(formatUserRecord),
    },
  });
}

function sendUserSuccess(res, statusCode, message, user) {
  return res.status(statusCode).json({
    success: true,
    message,
    data: {
      user: formatUserRecord(user),
    },
  });
}

function sendUserDeleted(res, id) {
  return res.status(200).json({
    success: true,
    message: 'User deleted successfully.',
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
  formatUserRecord,
  sendUsersList,
  sendUserSuccess,
  sendUserDeleted,
  sendError,
};


function formatUser(user) {
  return {
    id: user._id ? user._id.toString() : '',
    name: user.name,
    email: user.email,
    mobile: user.mobile || '',
    role: user.role,
    branch: user.branch,
    status: user.status,
    allowedModules: Array.isArray(user.allowedModules) ? user.allowedModules : [],
  };
}

function sendLoginSuccess(res, { token, user }) {
  return res.status(200).json({
    success: true,
    message: 'Login successful.',
    data: {
      token,
      user: formatUser(user),
    },
  });
}

function sendMeSuccess(res, user) {
  return res.status(200).json({
    success: true,
    data: {
      user: formatUser(user),
    },
  });
}

function sendLogoutSuccess(res) {
  return res.status(200).json({
    success: true,
    message: 'Logged out successfully.',
  });
}

function sendError(res, statusCode, message) {
  return res.status(statusCode).json({
    success: false,
    message,
  });
}

module.exports = {
  sendLoginSuccess,
  sendMeSuccess,
  sendLogoutSuccess,
  sendError,
};

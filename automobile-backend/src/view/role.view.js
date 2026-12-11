function formatRole(role) {
  return {
    id: role._id ? role._id.toString() : role.id || '',
    name: role.name,
    description: role.description || '',
    isDefault: Boolean(role.isDefault),
    modules: Array.isArray(role.modules) ? role.modules : [],
    createdAt:
      role.createdAtLabel ||
      (role.isDefault
        ? 'System Default'
        : role.createdAt
          ? new Date(role.createdAt).toLocaleDateString('en-IN', {
              day: '2-digit',
              month: 'short',
              year: 'numeric',
            })
          : ''),
  };
}

function sendRolesList(res, roles) {
  return res.status(200).json({
    success: true,
    data: {
      roles: roles.map(formatRole),
    },
  });
}

function sendRoleSuccess(res, statusCode, message, role) {
  return res.status(statusCode).json({
    success: true,
    message,
    data: {
      role: formatRole(role),
    },
  });
}

function sendRoleDeleted(res, id) {
  return res.status(200).json({
    success: true,
    message: 'Role removed successfully.',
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
  formatRole,
  sendRolesList,
  sendRoleSuccess,
  sendRoleDeleted,
  sendError,
};

function formatNotification(doc, userEmail = '') {
  const normalizedEmail = String(userEmail || '').trim().toLowerCase();
  const readByList = Array.isArray(doc.readBy) ? doc.readBy : [];
  return {
    id: doc._id ? doc._id.toString() : '',
    title: doc.title,
    message: doc.message,
    category: doc.category,
    severity: doc.severity,
    targetRoles: Array.isArray(doc.targetRoles) ? doc.targetRoles : [],
    targetNavId: doc.targetNavId || '',
    referenceId: doc.referenceId || '',
    actorName: doc.actorName || 'System',
    isRead: normalizedEmail ? readByList.includes(normalizedEmail) : false,
    createdAt: doc.createdAt,
  };
}

function sendNotificationList(res, { notifications, unreadCount, userEmail }) {
  return res.status(200).json({
    success: true,
    data: {
      notifications: notifications.map((n) => formatNotification(n, userEmail)),
      unreadCount,
    },
  });
}

function sendNotification(res, statusCode, message, notification, userEmail) {
  return res.status(statusCode).json({
    success: true,
    message,
    data: {
      notification: formatNotification(notification, userEmail),
    },
  });
}

function sendActionSuccess(res, message, data = {}) {
  return res.status(200).json({
    success: true,
    message,
    data,
  });
}

function sendError(res, statusCode, message) {
  return res.status(statusCode).json({
    success: false,
    message,
  });
}

module.exports = {
  formatNotification,
  sendNotificationList,
  sendNotification,
  sendActionSuccess,
  sendError,
};

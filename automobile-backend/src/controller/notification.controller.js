const mongoose = require('mongoose');
const {
  Notification,
  NOTIFICATION_CATEGORIES,
} = require('../model/notification.model');
const notificationView = require('../view/notification.view');
const { emitToTargets } = require('../socket/socketServer');
const { readQueryFilters, escapeRegex } = require('./queryFilters');

function buildRoleFilter(userRole) {
  const role = String(userRole || '').trim();
  const lower = role.toLowerCase();
  if (lower === 'super admin') {
    return {};
  }
  return {
    $or: [
      { targetRoles: { $size: 0 } },
      { targetRoles: new RegExp(`^${role.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') },
    ],
  };
}

async function createAndEmitNotification({
  title,
  message,
  category = 'System',
  severity = 'info',
  targetRoles = [],
  targetNavId = '',
  referenceId = '',
  actorName = 'System',
}) {
  try {
    const doc = await Notification.create({
      title,
      message,
      category,
      severity,
      targetRoles,
      targetNavId,
      referenceId,
      actorName,
      readBy: [],
    });

    const formatted = notificationView.formatNotification(doc, '');
    emitToTargets(targetRoles, 'notification:new', formatted);
    return formatted;
  } catch (error) {
    console.error('Emit notification error:', error);
    return null;
  }
}

async function listNotifications(req, res) {
  try {
    const userEmail = String(req.user?.email || '').trim().toLowerCase();
    const filter = buildRoleFilter(req.user?.role);
    const parsed = readQueryFilters(req, {
      search: {},
      read: { values: ['unread', 'read'], allValue: 'all' },
      category: { values: NOTIFICATION_CATEGORIES },
    });
    if (parsed.error) return notificationView.sendError(res, 400, parsed.error);
    const { search, read, category } = parsed.values;
    if (category) filter.category = category;
    if (read === 'read') {
      filter.readBy = userEmail ? { $in: [userEmail] } : { $in: [] };
    } else if (read === 'unread' && userEmail) {
      filter.readBy = { $nin: [userEmail] };
    }
    if (search) {
      const regex = new RegExp(escapeRegex(search), 'i');
      filter.$and = (filter.$and || []).concat({
        $or: [
          { title: regex },
          { message: regex },
          { category: regex },
          { referenceId: regex },
          { actorName: regex },
        ],
      });
    }

    const notifications = await Notification.find(filter)
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();

    const unreadCount = notifications.filter(
      (n) => !Array.isArray(n.readBy) || !n.readBy.includes(userEmail),
    ).length;

    return notificationView.sendNotificationList(res, {
      notifications,
      unreadCount,
      userEmail,
    });
  } catch (error) {
    console.error('List notifications error:', error);
    return notificationView.sendError(
      res,
      500,
      'Failed to load notifications.',
    );
  }
}

async function markNotificationAsRead(req, res) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return notificationView.sendError(res, 400, 'Invalid notification ID.');
    }

    const userEmail = String(req.user?.email || '').trim().toLowerCase();
    const updated = await Notification.findByIdAndUpdate(
      id,
      userEmail ? { $addToSet: { readBy: userEmail } } : {},
      { new: true },
    ).lean();

    if (!updated) {
      return notificationView.sendError(res, 404, 'Notification not found.');
    }

    return notificationView.sendNotification(
      res,
      200,
      'Notification marked as read.',
      updated,
      userEmail,
    );
  } catch (error) {
    console.error('Mark notification read error:', error);
    return notificationView.sendError(
      res,
      500,
      'Failed to mark notification as read.',
    );
  }
}

async function markAllNotificationsAsRead(req, res) {
  try {
    const userEmail = String(req.user?.email || '').trim().toLowerCase();
    if (!userEmail) {
      return notificationView.sendActionSuccess(
        res,
        'All notifications marked as read.',
      );
    }

    const filter = buildRoleFilter(req.user?.role);
    await Notification.updateMany(filter, {
      $addToSet: { readBy: userEmail },
    });

    return notificationView.sendActionSuccess(
      res,
      'All notifications marked as read.',
    );
  } catch (error) {
    console.error('Mark all notifications read error:', error);
    return notificationView.sendError(
      res,
      500,
      'Failed to mark all notifications as read.',
    );
  }
}

async function deleteNotification(req, res) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return notificationView.sendError(res, 400, 'Invalid notification ID.');
    }

    const deleted = await Notification.findByIdAndDelete(id).lean();
    if (!deleted) {
      return notificationView.sendError(res, 404, 'Notification not found.');
    }

    return notificationView.sendActionSuccess(res, 'Notification deleted.', {
      id,
    });
  } catch (error) {
    console.error('Delete notification error:', error);
    return notificationView.sendError(
      res,
      500,
      'Failed to delete notification.',
    );
  }
}

module.exports = {
  createAndEmitNotification,
  listNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  deleteNotification,
};

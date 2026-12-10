const mongoose = require('mongoose');

const NOTIFICATION_CATEGORIES = [
  'Stock Request',
  'Incoming Stock',
  'Job Card',
  'Vehicle Sale',
  'Invoice',
  'Low Stock',
  'System',
];

const NOTIFICATION_SEVERITIES = ['info', 'success', 'warning', 'danger'];

const notificationSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    message: {
      type: String,
      required: true,
      trim: true,
    },
    category: {
      type: String,
      enum: NOTIFICATION_CATEGORIES,
      default: 'System',
    },
    severity: {
      type: String,
      enum: NOTIFICATION_SEVERITIES,
      default: 'info',
    },
    targetRoles: {
      type: [String],
      default: [],
    },
    targetNavId: {
      type: String,
      default: '',
      trim: true,
    },
    referenceId: {
      type: String,
      default: '',
      trim: true,
    },
    actorName: {
      type: String,
      default: 'System',
      trim: true,
    },
    readBy: {
      type: [String],
      default: [],
    },
  },
  {
    timestamps: true,
  },
);

notificationSchema.index({ createdAt: -1 });

const Notification = mongoose.model('Notification', notificationSchema);

module.exports = {
  Notification,
  NOTIFICATION_CATEGORIES,
  NOTIFICATION_SEVERITIES,
};

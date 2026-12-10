const mongoose = require('mongoose');

const ATTENDANCE_STATUSES = [
  'Present',
  'Absent',
  'Half Day',
  'Late',
  'On Leave',
];

const LEAVE_TYPES = [
  'Casual Leave',
  'Sick Leave',
  'Earned Leave',
  'Emergency Leave',
  'Unpaid Leave',
];

const LEAVE_STATUSES = ['Pending', 'Approved', 'Rejected'];

const attendanceRecordSchema = new mongoose.Schema(
  {
    staffKey: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    userEmail: {
      type: String,
      default: '',
      lowercase: true,
      trim: true,
    },
    userName: {
      type: String,
      required: true,
      trim: true,
    },
    userRole: {
      type: String,
      default: 'Staff',
      trim: true,
    },
    branchName: {
      type: String,
      default: '',
      trim: true,
    },
    date: {
      type: String,
      required: true,
      trim: true,
    },
    status: {
      type: String,
      enum: ATTENDANCE_STATUSES,
      default: 'Present',
    },
    checkInTime: {
      type: String,
      default: '',
      trim: true,
    },
    checkOutTime: {
      type: String,
      default: '',
      trim: true,
    },
    notes: {
      type: String,
      default: '',
      trim: true,
    },
    markedBy: {
      type: String,
      default: '',
      trim: true,
    },
  },
  {
    timestamps: true,
  },
);

attendanceRecordSchema.index({ staffKey: 1, date: 1 }, { unique: true });

const leaveRequestSchema = new mongoose.Schema(
  {
    leaveCode: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    staffKey: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    userEmail: {
      type: String,
      default: '',
      lowercase: true,
      trim: true,
    },
    userName: {
      type: String,
      required: true,
      trim: true,
    },
    userRole: {
      type: String,
      default: 'Staff',
      trim: true,
    },
    branchName: {
      type: String,
      default: '',
      trim: true,
    },
    leaveType: {
      type: String,
      enum: LEAVE_TYPES,
      default: 'Casual Leave',
    },
    fromDate: {
      type: String,
      required: true,
      trim: true,
    },
    toDate: {
      type: String,
      required: true,
      trim: true,
    },
    daysCount: {
      type: Number,
      required: true,
      min: 1,
    },
    reason: {
      type: String,
      required: true,
      trim: true,
    },
    status: {
      type: String,
      enum: LEAVE_STATUSES,
      default: 'Pending',
    },
    reviewedBy: {
      type: String,
      default: '',
      trim: true,
    },
    reviewNote: {
      type: String,
      default: '',
      trim: true,
    },
    reviewedAt: {
      type: String,
      default: '',
      trim: true,
    },
  },
  {
    timestamps: true,
  },
);

leaveRequestSchema.index({ staffKey: 1, fromDate: -1 });

const AttendanceRecord = mongoose.model(
  'AttendanceRecord',
  attendanceRecordSchema,
);
const LeaveRequest = mongoose.model('LeaveRequest', leaveRequestSchema);

module.exports = {
  AttendanceRecord,
  LeaveRequest,
  ATTENDANCE_STATUSES,
  LEAVE_TYPES,
  LEAVE_STATUSES,
};

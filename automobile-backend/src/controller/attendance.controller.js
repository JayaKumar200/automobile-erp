const mongoose = require('mongoose');
const {
  AttendanceRecord,
  LeaveRequest,
  ATTENDANCE_STATUSES,
  LEAVE_TYPES,
  LEAVE_STATUSES,
} = require('../model/attendance.model');
const User = require('../model/user.model');
const attendanceView = require('../view/attendance.view');
const { createAndEmitNotification } = require('./notification.controller');
const { emitToTargets } = require('../socket/socketServer');
const { readQueryFilters, addSearchFilter } = require('./queryFilters');

function makeStaffKey(email, name) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  if (cleanEmail) return cleanEmail;
  return String(name || '').trim().toLowerCase();
}

function computeDaysInclusive(fromIso, toIso) {
  const [fy, fm, fd] = String(fromIso).split('-').map(Number);
  const [ty, tm, td] = String(toIso).split('-').map(Number);
  if (!fy || !fm || !fd || !ty || !tm || !td) return 0;
  const start = new Date(Date.UTC(fy, fm - 1, fd));
  const end = new Date(Date.UTC(ty, tm - 1, td));
  const diff = Math.round((end.getTime() - start.getTime()) / 86400000) + 1;
  return diff;
}

function enumerateDatesInclusive(fromIso, toIso, maxDays = 60) {
  const [fy, fm, fd] = String(fromIso).split('-').map(Number);
  const [ty, tm, td] = String(toIso).split('-').map(Number);
  const start = new Date(Date.UTC(fy, fm - 1, fd));
  const end = new Date(Date.UTC(ty, tm - 1, td));
  const dates = [];
  const cursor = new Date(start);
  while (cursor <= end && dates.length < maxDays) {
    dates.push(cursor.toISOString().slice(0, 10));
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return dates;
}

async function generateNextLeaveCode() {
  const existing = await LeaveRequest.find({}, { leaveCode: 1 }).lean();
  const maxSeq = existing.reduce((max, item) => {
    const parts = String(item.leaveCode || '').split('-');
    const tail = Number(parts[parts.length - 1]);
    return Number.isFinite(tail) ? Math.max(max, tail) : max;
  }, 1000);
  return `LEV-${maxSeq + 1}`;
}

function buildUserSummaries({ records, leaves, dbUsers, monthFilter }) {
  const summaryMap = new Map();

  const ensureEntry = ({
    staffKey,
    userEmail,
    userName,
    userRole,
    branchName,
  }) => {
    if (!staffKey) return null;
    const existing = summaryMap.get(staffKey);
    if (existing) {
      if (!existing.userEmail && userEmail) existing.userEmail = userEmail;
      if (!existing.branchName && branchName) existing.branchName = branchName;
      return existing;
    }
    const created = {
      staffKey,
      userEmail: userEmail || '',
      userName: userName || userEmail || 'Staff',
      userRole: userRole || 'Staff',
      branchName: branchName || '',
      presentCount: 0,
      halfDayCount: 0,
      lateCount: 0,
      absentCount: 0,
      leaveCount: 0,
      pendingLeaveRequests: 0,
      approvedLeaveRequests: 0,
      totalMarkedDays: 0,
    };
    summaryMap.set(staffKey, created);
    return created;
  };

  for (const u of dbUsers) {
    const key = makeStaffKey(u.email, u.name);
    ensureEntry({
      staffKey: key,
      userEmail: u.email,
      userName: u.name,
      userRole: u.role,
      branchName: u.branch,
    });
  }

  for (const rec of records) {
    if (monthFilter && !String(rec.date).startsWith(monthFilter)) continue;
    const entry = ensureEntry({
      staffKey: rec.staffKey,
      userEmail: rec.userEmail,
      userName: rec.userName,
      userRole: rec.userRole,
      branchName: rec.branchName,
    });
    if (!entry) continue;

    entry.totalMarkedDays += 1;
    switch (rec.status) {
      case 'Present':
        entry.presentCount += 1;
        break;
      case 'Half Day':
        entry.halfDayCount += 1;
        entry.presentCount += 0.5;
        break;
      case 'Late':
        entry.lateCount += 1;
        entry.presentCount += 1;
        break;
      case 'Absent':
        entry.absentCount += 1;
        break;
      case 'On Leave':
        entry.leaveCount += 1;
        break;
      default:
        break;
    }
  }

  // Track approved leave day totals in case leave wasn't backed by attendance rows
  const approvedDaysByStaff = new Map();
  for (const lv of leaves) {
    const entry = ensureEntry({
      staffKey: lv.staffKey,
      userEmail: lv.userEmail,
      userName: lv.userName,
      userRole: lv.userRole,
      branchName: lv.branchName,
    });
    if (!entry) continue;

    if (lv.status === 'Pending') {
      entry.pendingLeaveRequests += 1;
    } else if (lv.status === 'Approved') {
      entry.approvedLeaveRequests += 1;
      const days = monthFilter
        ? enumerateDatesInclusive(lv.fromDate, lv.toDate).filter((d) =>
            d.startsWith(monthFilter),
          ).length
        : Number(lv.daysCount) || 1;
      approvedDaysByStaff.set(
        lv.staffKey,
        (approvedDaysByStaff.get(lv.staffKey) || 0) + days,
      );
    }
  }

  for (const [key, entry] of summaryMap.entries()) {
    const reqDays = approvedDaysByStaff.get(key) || 0;
    if (reqDays > entry.leaveCount) {
      entry.leaveCount = reqDays;
    }
  }

  return Array.from(summaryMap.values()).sort((a, b) =>
    a.userName.localeCompare(b.userName),
  );
}

async function getAttendanceOverview(req, res) {
  try {
    const parsed = readQueryFilters(req, {
      month: { allValue: null },
      search: {},
      status: { values: ATTENDANCE_STATUSES },
      leaveStatus: { values: LEAVE_STATUSES },
      staff: {},
    });
    if (parsed.error) return attendanceView.sendError(res, 400, parsed.error);
    const { month, search, status, leaveStatus, staff } = parsed.values;
    if (month && !/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
      return attendanceView.sendError(res, 400, 'Invalid month filter.');
    }

    const isSuperAdmin =
      String(req.user?.role || '').trim().toLowerCase() === 'super admin';
    const monthFilter = month;

    const currentEmail = String(req.user?.email || '').trim().toLowerCase();
    const recordFilter = isSuperAdmin ? {} : { staffKey: currentEmail };
    const leaveFilter = isSuperAdmin ? {} : { staffKey: currentEmail };
    const userFilter = isSuperAdmin ? {} : { email: currentEmail };
    if (staff) {
      if (!isSuperAdmin && staff.toLowerCase() !== currentEmail) {
        return attendanceView.sendError(
          res,
          403,
          'You can only filter attendance for your own account.',
        );
      }
      if (isSuperAdmin) {
        recordFilter.staffKey = staff;
        leaveFilter.staffKey = staff;
        userFilter.email = staff;
      }
    }
    if (status) recordFilter.status = status;
    if (leaveStatus) leaveFilter.status = leaveStatus;
    addSearchFilter(recordFilter, search, [
      'userName',
      'userRole',
      'date',
      'notes',
      'branchName',
    ]);
    addSearchFilter(leaveFilter, search, [
      'leaveCode',
      'userName',
      'leaveType',
      'reason',
      'branchName',
    ]);
    addSearchFilter(userFilter, search, ['name', 'email', 'role', 'branch']);

    const [records, leaves, dbUsers] = await Promise.all([
      AttendanceRecord.find(recordFilter).sort({ date: -1, createdAt: -1 }).lean(),
      LeaveRequest.find(leaveFilter).sort({ createdAt: -1 }).lean(),
      User.find(userFilter, { name: 1, email: 1, role: 1, branch: 1 }).lean(),
    ]);

    const userSummaries = buildUserSummaries({
      records,
      leaves,
      dbUsers,
      monthFilter,
    });

    const filteredRecords = monthFilter
      ? records.filter((r) => String(r.date).startsWith(monthFilter))
      : records;

    return attendanceView.sendOverview(res, {
      records: filteredRecords,
      leaves,
      userSummaries,
    });
  } catch (error) {
    console.error('Get attendance overview error:', error);
    return attendanceView.sendError(
      res,
      500,
      'Failed to load attendance and leave data.',
    );
  }
}

async function markAttendance(req, res) {
  try {
    const userName =
      typeof req.body?.userName === 'string' ? req.body.userName.trim() : '';
    const userEmail =
      typeof req.body?.userEmail === 'string'
        ? req.body.userEmail.trim().toLowerCase()
        : '';
    const userRole =
      typeof req.body?.userRole === 'string' && req.body.userRole.trim()
        ? req.body.userRole.trim()
        : req.user?.role || 'Staff';
    const branchName =
      typeof req.body?.branchName === 'string' ? req.body.branchName.trim() : '';
    const date = typeof req.body?.date === 'string' ? req.body.date.trim() : '';
    const status = req.body?.status || 'Present';
    const checkInTime =
      typeof req.body?.checkInTime === 'string'
        ? req.body.checkInTime.trim()
        : '';
    const checkOutTime =
      typeof req.body?.checkOutTime === 'string'
        ? req.body.checkOutTime.trim()
        : '';
    const notes =
      typeof req.body?.notes === 'string' ? req.body.notes.trim() : '';

    if (!userName || userName.length < 2) {
      return attendanceView.sendError(
        res,
        400,
        'Staff / employee name is required.',
      );
    }
    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return attendanceView.sendError(
        res,
        400,
        'A valid attendance date (YYYY-MM-DD) is required.',
      );
    }
    if (!ATTENDANCE_STATUSES.includes(status)) {
      return attendanceView.sendError(res, 400, 'Invalid attendance status.');
    }

    const staffKey = makeStaffKey(userEmail, userName);
    const markedBy =
      (typeof req.body?.markedBy === 'string' && req.body.markedBy.trim()) ||
      req.user?.email ||
      userName;

    const saved = await AttendanceRecord.findOneAndUpdate(
      { staffKey, date },
      {
        $set: {
          staffKey,
          userEmail,
          userName,
          userRole,
          branchName,
          date,
          status,
          checkInTime,
          checkOutTime,
          notes,
          markedBy,
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    ).lean();

    emitToTargets([], 'attendance:updated', { type: 'record', date });

    return attendanceView.sendRecord(
      res,
      200,
      `Marked ${userName} as ${status} for ${date}.`,
      saved,
    );
  } catch (error) {
    console.error('Mark attendance error:', error);
    return attendanceView.sendError(res, 500, 'Failed to save attendance.');
  }
}

async function deleteAttendanceRecord(req, res) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return attendanceView.sendError(res, 400, 'Invalid attendance record ID.');
    }

    const deleted = await AttendanceRecord.findByIdAndDelete(id).lean();
    if (!deleted) {
      return attendanceView.sendError(res, 404, 'Attendance record not found.');
    }

    emitToTargets([], 'attendance:updated', { type: 'deleted', id });
    return attendanceView.sendDeleted(res, id);
  } catch (error) {
    console.error('Delete attendance error:', error);
    return attendanceView.sendError(res, 500, 'Failed to delete record.');
  }
}

async function createLeaveRequest(req, res) {
  try {
    const userName =
      typeof req.body?.userName === 'string' ? req.body.userName.trim() : '';
    const userEmail =
      typeof req.body?.userEmail === 'string'
        ? req.body.userEmail.trim().toLowerCase()
        : '';
    const userRole =
      typeof req.body?.userRole === 'string' && req.body.userRole.trim()
        ? req.body.userRole.trim()
        : req.user?.role || 'Staff';
    const branchName =
      typeof req.body?.branchName === 'string' ? req.body.branchName.trim() : '';
    const leaveType = req.body?.leaveType || 'Casual Leave';
    const fromDate =
      typeof req.body?.fromDate === 'string' ? req.body.fromDate.trim() : '';
    const toDate =
      typeof req.body?.toDate === 'string' ? req.body.toDate.trim() : '';
    const reason =
      typeof req.body?.reason === 'string' ? req.body.reason.trim() : '';

    if (!userName || userName.length < 2) {
      return attendanceView.sendError(res, 400, 'Staff name is required.');
    }
    if (!LEAVE_TYPES.includes(leaveType)) {
      return attendanceView.sendError(res, 400, 'Invalid leave type.');
    }
    const now = new Date();
    const todayIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    if (!fromDate || !toDate) {
      return attendanceView.sendError(
        res,
        400,
        'From date and To date are required.',
      );
    }
    if (fromDate < todayIso) {
      return attendanceView.sendError(
        res,
        400,
        'Past dates are not allowed for leave requests.',
      );
    }
    if (toDate < fromDate) {
      return attendanceView.sendError(
        res,
        400,
        'To date cannot be earlier than From date.',
      );
    }
    if (!reason || reason.length < 4) {
      return attendanceView.sendError(
        res,
        400,
        'Leave reason is required (min 4 characters).',
      );
    }

    const daysCount = Math.max(1, computeDaysInclusive(fromDate, toDate));
    const leaveCode = await generateNextLeaveCode();
    const staffKey = makeStaffKey(userEmail, userName);

    const created = await LeaveRequest.create({
      leaveCode,
      staffKey,
      userEmail,
      userName,
      userRole,
      branchName,
      leaveType,
      fromDate,
      toDate,
      daysCount,
      reason,
      status: 'Pending',
    });

    emitToTargets([], 'attendance:updated', { type: 'leave-created' });

    await createAndEmitNotification({
      title: `New Leave Request (${created.leaveCode})`,
      message: `${created.userName} (${created.userRole}) applied for ${created.daysCount} day(s) ${created.leaveType} (${created.fromDate} to ${created.toDate}).`,
      category: 'System',
      severity: 'warning',
      targetRoles: ['Super Admin'],
      targetNavId: 'attendance',
      referenceId: created.leaveCode,
      actorName: created.userName,
    });

    return attendanceView.sendLeave(
      res,
      201,
      `Leave request ${created.leaveCode} submitted for approval.`,
      created,
    );
  } catch (error) {
    console.error('Create leave error:', error);
    return attendanceView.sendError(res, 500, 'Failed to submit leave request.');
  }
}

async function approveLeaveRequest(req, res) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return attendanceView.sendError(res, 400, 'Invalid leave request ID.');
    }
    if (String(req.user?.role || '').trim().toLowerCase() !== 'super admin') {
      return attendanceView.sendError(
        res,
        403,
        'Only Super Admin can approve leave requests.',
      );
    }

    const existing = await LeaveRequest.findById(id);
    if (!existing) {
      return attendanceView.sendError(res, 404, 'Leave request not found.');
    }

    const reviewer =
      (typeof req.body?.reviewedBy === 'string' &&
        req.body.reviewedBy.trim()) ||
      req.user?.email ||
      'Super Admin';

    existing.status = 'Approved';
    existing.reviewedBy = reviewer;
    existing.reviewNote =
      typeof req.body?.reviewNote === 'string' ? req.body.reviewNote.trim() : '';
    existing.reviewedAt = new Date().toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
    const updated = await existing.save();

    // Auto-record 'On Leave' entries in attendance ledger for approved dates
    const leaveDates = enumerateDatesInclusive(
      updated.fromDate,
      updated.toDate,
    );
    await Promise.all(
      leaveDates.map((dateStr) =>
        AttendanceRecord.findOneAndUpdate(
          { staffKey: updated.staffKey, date: dateStr },
          {
            $set: {
              staffKey: updated.staffKey,
              userEmail: updated.userEmail,
              userName: updated.userName,
              userRole: updated.userRole,
              branchName: updated.branchName,
              date: dateStr,
              status: 'On Leave',
              notes: `${updated.leaveType} (${updated.leaveCode})`,
              markedBy: reviewer,
            },
          },
          { upsert: true, setDefaultsOnInsert: true },
        ),
      ),
    );

    emitToTargets([], 'attendance:updated', { type: 'leave-approved' });

    await createAndEmitNotification({
      title: `Leave Request Approved (${updated.leaveCode})`,
      message: `${updated.userName}'s ${updated.leaveType} (${updated.fromDate} to ${updated.toDate}, ${updated.daysCount} day(s)) was approved by ${reviewer}.`,
      category: 'System',
      severity: 'success',
      targetRoles: updated.userRole ? [updated.userRole, 'Super Admin'] : [],
      targetNavId: 'attendance',
      referenceId: updated.leaveCode,
      actorName: reviewer,
    });

    return attendanceView.sendLeave(
      res,
      200,
      `Leave request ${updated.leaveCode} approved.`,
      updated,
    );
  } catch (error) {
    console.error('Approve leave error:', error);
    return attendanceView.sendError(res, 500, 'Failed to approve leave request.');
  }
}

async function rejectLeaveRequest(req, res) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return attendanceView.sendError(res, 400, 'Invalid leave request ID.');
    }
    if (String(req.user?.role || '').trim().toLowerCase() !== 'super admin') {
      return attendanceView.sendError(
        res,
        403,
        'Only Super Admin can reject leave requests.',
      );
    }

    const reviewer =
      (typeof req.body?.reviewedBy === 'string' &&
        req.body.reviewedBy.trim()) ||
      req.user?.email ||
      'Super Admin';

    const updated = await LeaveRequest.findByIdAndUpdate(
      id,
      {
        $set: {
          status: 'Rejected',
          reviewedBy: reviewer,
          reviewNote:
            typeof req.body?.reviewNote === 'string'
              ? req.body.reviewNote.trim()
              : '',
          reviewedAt: new Date().toLocaleDateString('en-GB', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
          }),
        },
      },
      { new: true },
    ).lean();

    if (!updated) {
      return attendanceView.sendError(res, 404, 'Leave request not found.');
    }

    emitToTargets([], 'attendance:updated', { type: 'leave-rejected' });

    await createAndEmitNotification({
      title: `Leave Request Rejected (${updated.leaveCode})`,
      message: `${updated.userName}'s ${updated.leaveType} (${updated.fromDate} to ${updated.toDate}) was rejected by ${reviewer}.`,
      category: 'System',
      severity: 'danger',
      targetRoles: updated.userRole ? [updated.userRole, 'Super Admin'] : [],
      targetNavId: 'attendance',
      referenceId: updated.leaveCode,
      actorName: reviewer,
    });

    return attendanceView.sendLeave(
      res,
      200,
      `Leave request ${updated.leaveCode} rejected.`,
      updated,
    );
  } catch (error) {
    console.error('Reject leave error:', error);
    return attendanceView.sendError(res, 500, 'Failed to reject leave request.');
  }
}

module.exports = {
  getAttendanceOverview,
  markAttendance,
  deleteAttendanceRecord,
  createLeaveRequest,
  approveLeaveRequest,
  rejectLeaveRequest,
};

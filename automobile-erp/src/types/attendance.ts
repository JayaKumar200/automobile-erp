export type AttendanceStatus =
  | 'Present'
  | 'Absent'
  | 'Half Day'
  | 'Late'
  | 'On Leave'

export type LeaveType =
  | 'Casual Leave'
  | 'Sick Leave'
  | 'Earned Leave'
  | 'Emergency Leave'
  | 'Unpaid Leave'

export type LeaveRequestStatus = 'Pending' | 'Approved' | 'Rejected'

export const ATTENDANCE_STATUSES: AttendanceStatus[] = [
  'Present',
  'Absent',
  'Half Day',
  'Late',
  'On Leave',
]

export const LEAVE_TYPES: LeaveType[] = [
  'Casual Leave',
  'Sick Leave',
  'Earned Leave',
  'Emergency Leave',
  'Unpaid Leave',
]

export const LEAVE_STATUSES: LeaveRequestStatus[] = [
  'Pending',
  'Approved',
  'Rejected',
]

export interface AttendanceRecordItem {
  id: string
  staffKey: string
  userEmail: string
  userName: string
  userRole: string
  branchName: string
  date: string
  status: AttendanceStatus
  checkInTime: string
  checkOutTime: string
  notes: string
  markedBy: string
}

export interface LeaveRequestItem {
  id: string
  leaveCode: string
  staffKey: string
  userEmail: string
  userName: string
  userRole: string
  branchName: string
  leaveType: LeaveType
  fromDate: string
  toDate: string
  daysCount: number
  reason: string
  status: LeaveRequestStatus
  reviewedBy: string
  reviewNote: string
  reviewedAt: string
}

export interface UserAttendanceSummary {
  staffKey: string
  userEmail: string
  userName: string
  userRole: string
  branchName: string
  presentCount: number
  halfDayCount: number
  lateCount: number
  absentCount: number
  leaveCount: number
  pendingLeaveRequests: number
  approvedLeaveRequests: number
  totalMarkedDays: number
}

export interface MarkAttendanceValues {
  userName: string
  userEmail: string
  userRole: string
  branchName: string
  date: string
  status: AttendanceStatus
  checkInTime: string
  checkOutTime: string
  notes: string
}

export interface CreateLeaveValues {
  userName: string
  userEmail: string
  userRole: string
  branchName: string
  leaveType: LeaveType
  fromDate: string
  toDate: string
  reason: string
}

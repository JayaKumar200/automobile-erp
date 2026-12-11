export type AppointmentStatus =
  | 'Scheduled'
  | 'Completed'
  | 'Converted'
  | 'Cancelled'

export const APPOINTMENT_STATUSES: AppointmentStatus[] = [
  'Scheduled',
  'Completed',
  'Converted',
  'Cancelled',
]

export const APPOINTMENT_TIME_SLOTS = [
  '09:30 AM',
  '10:30 AM',
  '12:00 PM',
  '02:30 PM',
  '04:00 PM',
  '05:30 PM',
]

export const APPOINTMENT_SERVICE_TYPES = [
  'Showroom Test Drive',
  'Periodic Maintenance',
  'Vehicle Inspection',
  'AC & Diagnostics',
  'Bodyshop Estimate',
  'Delivery Consultation',
]

export interface CreateAppointmentValues {
  customerId?: string
  customerName: string
  customerPhone: string
  customerEmail?: string
  city?: string
  vehicleRegNo?: string
  vehicleModel?: string
  branchName?: string
  appointmentDate: string
  timeSlot: string
  serviceType: string
  notes?: string
  bookedBy?: string
}

export interface AppointmentRecord extends CreateAppointmentValues {
  id: string
  appointmentCode: string
  status: AppointmentStatus
  createdAt?: string
}

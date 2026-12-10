export type BayType =
  | 'General Service'
  | 'Express Service'
  | 'Wheel Alignment'
  | 'EV & Hybrid'
  | 'Mechanical & Brakes'
  | 'Body & Paint'
  | 'Washing & Detailing'

export type BayStatus = 'Active' | 'Maintenance' | 'Inactive'

export type TechnicianSpecialization =
  | 'General Service'
  | 'Engine & Transmission'
  | 'Electrical & Diagnostics'
  | 'EV & Hybrid'
  | 'Brakes & Suspension'
  | 'AC & Cooling'
  | 'Wheel Alignment'
  | 'Body & Paint'

export type TechnicianStatus = 'Available' | 'Busy' | 'Off Duty' | 'Inactive'

export const BAY_TYPES: BayType[] = [
  'General Service',
  'Express Service',
  'Wheel Alignment',
  'EV & Hybrid',
  'Mechanical & Brakes',
  'Body & Paint',
  'Washing & Detailing',
]

export const BAY_STATUSES: BayStatus[] = ['Active', 'Maintenance', 'Inactive']

export const TECHNICIAN_SPECIALIZATIONS: TechnicianSpecialization[] = [
  'General Service',
  'Engine & Transmission',
  'Electrical & Diagnostics',
  'EV & Hybrid',
  'Brakes & Suspension',
  'AC & Cooling',
  'Wheel Alignment',
  'Body & Paint',
]

export const TECHNICIAN_STATUSES: TechnicianStatus[] = [
  'Available',
  'Busy',
  'Off Duty',
  'Inactive',
]

export interface WorkshopBayItem {
  id: string
  name: string
  bayType: BayType
  branchName: string
  status: BayStatus
  notes: string
}

export interface WorkshopBayFormValues {
  name: string
  bayType: BayType
  branchName: string
  status: BayStatus
  notes: string
}

export interface WorkshopTechnicianItem {
  id: string
  name: string
  employeeCode: string
  phone: string
  specialization: TechnicianSpecialization
  branchName: string
  status: TechnicianStatus
}

export interface WorkshopTechnicianFormValues {
  name: string
  employeeCode: string
  phone: string
  specialization: TechnicianSpecialization
  branchName: string
  status: TechnicianStatus
}

import type { FuelType } from '@/types/vehicles'

export type JobCardWorkflowStatus =
  | 'Pending Approval'
  | 'In Service'
  | 'Parts Waiting'
  | 'Quality Check'
  | 'Ready for Delivery'
  | 'Completed'
  | 'Cancelled'

export type JobCardPriority = 'Normal' | 'Urgent' | 'Express'

export type JobCardFuelLevel = 'Empty' | '25%' | '50%' | '75%' | 'Full'

export type JobCardTaskCategory = 'Labour' | 'Spare Part' | 'Inspection'

export const JOB_CARD_STATUSES: JobCardWorkflowStatus[] = [
  'Pending Approval',
  'In Service',
  'Parts Waiting',
  'Quality Check',
  'Ready for Delivery',
  'Completed',
  'Cancelled',
]

export const JOB_CARD_PRIORITIES: JobCardPriority[] = [
  'Normal',
  'Urgent',
  'Express',
]

export const JOB_CARD_FUEL_LEVELS: JobCardFuelLevel[] = [
  'Empty',
  '25%',
  '50%',
  '75%',
  'Full',
]

export const JOB_CARD_TASK_CATEGORIES: JobCardTaskCategory[] = [
  'Labour',
  'Spare Part',
  'Inspection',
]

export interface JobCardTaskItem {
  id: string
  title: string
  category: JobCardTaskCategory
  partId?: string
  quantity: number
  unitCost: number
  completed: boolean
}

export interface JobCardItem {
  id: string
  jobCardNumber: string
  customerId: string
  customerName: string
  customerPhone: string
  customerEmail: string
  billingAddress: string
  billingCity: string
  billingCountry: string
  billingPincode: string
  customerGstin: string
  vehicleId: string
  vehicleRegNo: string
  vehicleModel: string
  fuelType: FuelType
  odometerKm: number
  fuelLevel: JobCardFuelLevel
  branchName: string
  serviceBay: string
  assignedTechnician: string
  serviceAdvisor: string
  priority: JobCardPriority
  status: JobCardWorkflowStatus
  checkInDate: string
  promisedDeliveryDate: string
  complaints: string
  advisorNotes: string
  tasks: JobCardTaskItem[]
  estimatedCost: number
  createdAt?: string
  updatedAt?: string
}

export interface JobCardFormValues {
  jobCardNumber: string
  customerId: string
  customerName: string
  customerPhone: string
  customerEmail: string
  billingAddress: string
  billingCity: string
  billingCountry: string
  billingPincode: string
  customerGstin: string
  vehicleId: string
  vehicleRegNo: string
  vehicleModel: string
  fuelType: FuelType
  odometerKm: string
  fuelLevel: JobCardFuelLevel
  branchName: string
  serviceBay: string
  assignedTechnician: string
  serviceAdvisor: string
  priority: JobCardPriority
  status: JobCardWorkflowStatus
  checkInDate: string
  promisedDeliveryDate: string
  complaints: string
  advisorNotes: string
  tasks: JobCardTaskItem[]
  estimatedCost: number
}

export interface JobCardSummaryStats {
  total: number
  pendingApproval: number
  inService: number
  partsWaiting: number
  qualityCheck: number
  readyForDelivery: number
  completed: number
  cancelled: number
  estimatedRevenue: number
}

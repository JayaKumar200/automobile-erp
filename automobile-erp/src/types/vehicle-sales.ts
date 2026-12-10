import type { FuelType, TransmissionType } from '@/types/vehicles'

export type VehicleSaleStage =
  | 'Enquiry'
  | 'Test Drive'
  | 'Booked'
  | 'Finance / RTO'
  | 'PDI Ready'
  | 'Delivered'
  | 'Cancelled'

export type VehicleFinanceType =
  | 'Cash / Self'
  | 'Bank Loan'
  | 'Corporate Lease'
  | 'Exchange + Loan'

export type VehicleSalePaymentStatus =
  | 'Unpaid'
  | 'Booking Paid'
  | 'Partially Paid'
  | 'Paid in Full'

export const VEHICLE_SALE_STAGES: VehicleSaleStage[] = [
  'Enquiry',
  'Test Drive',
  'Booked',
  'Finance / RTO',
  'PDI Ready',
  'Delivered',
  'Cancelled',
]

export const VEHICLE_FINANCE_TYPES: VehicleFinanceType[] = [
  'Cash / Self',
  'Bank Loan',
  'Corporate Lease',
  'Exchange + Loan',
]

export const VEHICLE_SALE_PAYMENT_STATUSES: VehicleSalePaymentStatus[] = [
  'Unpaid',
  'Booking Paid',
  'Partially Paid',
  'Paid in Full',
]

export interface VehicleSaleItem {
  id: string
  dealNumber: string
  saleDate: string
  expectedDeliveryDate: string
  branchName: string
  salesExecutive: string
  customerId: string
  customerName: string
  customerPhone: string
  customerEmail: string
  vehicleMake: string
  vehicleModel: string
  variant: string
  color: string
  fuelType: FuelType
  transmission: TransmissionType
  vin: string
  engineNumber: string
  exShowroomPrice: number
  rtoAndRoadTax: number
  insuranceAmount: number
  accessoriesAmount: number
  discountAmount: number
  onRoadPrice: number
  bookingAmountPaid: number
  financeType: VehicleFinanceType
  financierName: string
  saleStage: VehicleSaleStage
  paymentStatus: VehicleSalePaymentStatus
  pdiCompleted: boolean
  rtoRegistered: boolean
  notes: string
  createdAt?: string
  updatedAt?: string
}

export interface VehicleSaleFormValues {
  dealNumber: string
  saleDate: string
  expectedDeliveryDate: string
  branchName: string
  salesExecutive: string
  customerId: string
  customerName: string
  customerPhone: string
  customerEmail: string
  vehicleMake: string
  vehicleModel: string
  variant: string
  color: string
  fuelType: FuelType
  transmission: TransmissionType
  vin: string
  engineNumber: string
  exShowroomPrice: string
  rtoAndRoadTax: string
  insuranceAmount: string
  accessoriesAmount: string
  discountAmount: string
  bookingAmountPaid: string
  financeType: VehicleFinanceType
  financierName: string
  saleStage: VehicleSaleStage
  paymentStatus: VehicleSalePaymentStatus
  pdiCompleted: boolean
  rtoRegistered: boolean
  notes: string
}

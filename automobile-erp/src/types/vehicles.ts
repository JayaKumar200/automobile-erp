export type FuelType = 'Diesel' | 'Petrol' | 'EV / Hybrid' | 'CNG'

export type TransmissionType = 'Automatic' | 'Manual'

export type InsuranceStatus = 'Valid' | 'Expiring in 30d' | 'Expired'

export type VehicleServiceStatus = 'In Service' | 'Inspection' | 'Ready' | 'Active'

export interface ServiceStage {
  id: string
  label: string
  completed: boolean
  active?: boolean
}

export interface InspectionCheckpoint {
  id: string
  label: string
  status: 'Passed' | 'Attention' | 'Pending'
}

export interface VehicleTimelineEntry {
  id: string
  jobCardNo: string
  title: string
  date: string
  summary: string
  state: 'active' | 'completed'
}

export interface VehicleFormValues {
  regNo: string
  model: string
  year: string
  fuelType: FuelType
  transmission: TransmissionType
  engineSpec: string
  ownerName: string
  ownerPhone: string
  ownerEmail: string
  billingAddress: string
  billingCity: string
  billingCountry: string
  billingPincode: string
  customerGstin: string
  vin: string
  engineNumber: string
  odometerKm: string
  insuranceProvider: string
  insuranceStatus: InsuranceStatus
  insuranceExpiryLabel: string
  rcVerified: boolean
  nextServiceKm: string
  imageUrl?: string
}

export interface VehicleRecord {
  id: string
  regNo: string
  model: string
  year: number
  fuelType: FuelType
  transmission: TransmissionType
  engineSpec: string
  ownerName: string
  ownerPhone: string
  ownerEmail: string
  billingAddress: string
  billingCity: string
  billingCountry: string
  billingPincode: string
  customerGstin: string
  vin: string
  engineNumber: string
  odometerKm: number
  insuranceProvider: string
  insuranceStatus: InsuranceStatus
  insuranceBadgeText: string
  insuranceExpiryLabel: string
  rcVerified: boolean
  nextServiceKm: number
  imageUrl?: string
  serviceStatus: VehicleServiceStatus
  serviceStages: ServiceStage[]
  inspectionChecklist: InspectionCheckpoint[]
  timeline: VehicleTimelineEntry[]
}

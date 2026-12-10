import type {
  VehicleSalePaymentStatus,
  VehicleSaleStage,
} from '@/types/vehicle-sales'

export function getSaleStageVariant(stage: VehicleSaleStage) {
  switch (stage) {
    case 'Enquiry':
      return 'secondary'
    case 'Test Drive':
    case 'Finance / RTO':
      return 'warning'
    case 'Booked':
    case 'PDI Ready':
      return 'info'
    case 'Delivered':
      return 'success'
    case 'Cancelled':
      return 'destructive'
  }
}

export function getSalePaymentVariant(status: VehicleSalePaymentStatus) {
  switch (status) {
    case 'Paid in Full':
      return 'success'
    case 'Booking Paid':
    case 'Partially Paid':
      return 'warning'
    case 'Unpaid':
      return 'destructive'
  }
}

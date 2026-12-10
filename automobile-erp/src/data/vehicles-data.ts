import type {
  InspectionCheckpoint,
  ServiceStage,
  VehicleRecord,
} from '@/types/vehicles'

export function createDefaultServiceStages(completedSteps = 0): ServiceStage[] {
  const labels = [
    'Vehicle Check-In & Job Card',
    'Bay Assignment & Diagnostics',
    'Periodic Service & Repairs',
    'Final Quality Check (QC)',
    'GST Billing & Delivery',
  ]
  return labels.map((label, idx) => ({
    id: `stage-${idx + 1}`,
    label,
    completed: idx < completedSteps,
    active: idx === completedSteps,
  }))
}

export function createDefaultInspectionChecklist(
  passedCount = 0,
): InspectionCheckpoint[] {
  const items = [
    'Engine Oil & Coolant Levels',
    'Brake Pads & Rotor Wear',
    'Suspension & Steering',
    'Battery / HV Health Check',
    'Tyre Tread & Wheel Alignment',
    'AC & Cabin Cooling',
    'Lights, Wipers & Sensors',
    'Road Test Verification',
  ]
  return items.map((label, idx) => ({
    id: `chk-${idx + 1}`,
    label,
    status:
      idx < passedCount
        ? 'Passed'
        : 'Pending',
  }))
}

export const INITIAL_VEHICLES: VehicleRecord[] = []

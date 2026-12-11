import { useState } from 'react'
import {
  AlertTriangle,
  CarFront,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FileCheck,
  FileWarning,
  Wrench,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { cn } from '@/lib/utils'
import type { VehicleRecord } from '@/types/vehicles'

interface VehicleDetailPanelProps {
  vehicle: VehicleRecord
  canTrackService?: boolean
  onToggleRcVerify: (vehicleId: string) => void
  onAdvanceServiceStage: (vehicleId: string) => void
  onToggleInspectionItem: (vehicleId: string, checkpointId: string) => void
}

export function VehicleDetailPanel({
  vehicle,
  canTrackService = false,
  onToggleRcVerify,
  onAdvanceServiceStage,
  onToggleInspectionItem,
}: VehicleDetailPanelProps) {
  const [trackingTab, setTrackingTab] = useState<'service' | 'inspection'>(
    'service',
  )

  const completedStages = vehicle.serviceStages.filter((s) => s.completed).length
  const serviceProgress = Math.round(
    (completedStages / vehicle.serviceStages.length) * 100,
  )

  const passedCheckpoints = vehicle.inspectionChecklist.filter(
    (c) => c.status === 'Passed',
  ).length
  const inspectionProgress = Math.round(
    (passedCheckpoints / vehicle.inspectionChecklist.length) * 100,
  )

  return (
    <Card className="border-border/80 shadow-xs">
      <CardContent className="flex flex-col gap-5 p-5 sm:p-6">
        {/* Vehicle Profile Header */}
        <div className="grid grid-cols-1 items-center gap-4 border-b border-border/80 pb-5 sm:grid-cols-12">
          <div className="relative overflow-hidden rounded-lg border border-border bg-[#175441] sm:col-span-5">
            <img
              src={vehicle.imageUrl || '/automobile-login-image.jpg'}
              alt={`${vehicle.model} service profile`}
              className="h-32 w-full object-cover opacity-95"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#175441]/90 via-transparent to-transparent" />
            <div className="absolute bottom-2 left-2.5 flex items-center gap-1.5 text-xs font-semibold text-white">
              <CarFront className="size-3.5" aria-hidden="true" />
              <span>{vehicle.fuelType}</span>
            </div>
          </div>

          <div className="flex flex-col gap-1 sm:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-sm font-bold text-[#175441]">
                {vehicle.regNo}
              </span>
              <Badge
                variant={
                  vehicle.serviceStatus === 'Ready'
                    ? 'success'
                    : vehicle.serviceStatus === 'Inspection'
                      ? 'warning'
                      : 'info'
                }
              >
                {vehicle.serviceStatus}
              </Badge>
            </div>
            <h2 className="text-lg font-bold tracking-tight text-foreground">
              {vehicle.model}
            </h2>
            <p className="text-xs text-muted-foreground">
              {vehicle.year} &bull; {vehicle.engineSpec} &bull;{' '}
              {vehicle.transmission}
            </p>
            <p className="mt-0.5 text-xs text-foreground">
              Owner:{' '}
              <span className="font-semibold text-[#175441]">
                {vehicle.ownerName}
              </span>{' '}
              <span className="text-muted-foreground">({vehicle.ownerPhone})</span>
            </p>
            {vehicle.ownerEmail && (
              <p className="text-xs text-muted-foreground">
                {vehicle.ownerEmail}
              </p>
            )}
          </div>
        </div>

        {(vehicle.billingAddress ||
          vehicle.billingCity ||
          vehicle.billingCountry ||
          vehicle.billingPincode ||
          vehicle.customerGstin) && (
          <section className="rounded-lg border border-border/80 bg-muted/25 p-4">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Billing Address
            </h3>
            <p className="mt-1 text-sm text-foreground">
              {[
                vehicle.billingAddress,
                vehicle.billingCity,
                vehicle.billingCountry,
                vehicle.billingPincode,
              ]
                .filter(Boolean)
                .join(', ') || 'Address not provided'}
            </p>
            {vehicle.customerGstin && (
              <p className="mt-1 text-xs text-muted-foreground">
                GSTIN: {vehicle.customerGstin}
              </p>
            )}
          </section>
        )}

        {/* Technical Specs, Engine Number & RC Document Verification */}
        <dl className="grid grid-cols-2 gap-x-4 gap-y-3.5 text-xs sm:grid-cols-3">
          <div>
            <dt className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              Chassis / VIN
            </dt>
            <dd className="mt-0.5 font-mono text-xs font-medium text-foreground break-all">
              {vehicle.vin}
            </dd>
          </div>

          <div>
            <dt className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              Engine Number
            </dt>
            <dd className="mt-0.5 font-mono text-xs font-bold text-[#175441]">
              {vehicle.engineNumber}
            </dd>
          </div>

          <div>
            <dt className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              Odometer Reading
            </dt>
            <dd className="mt-0.5 font-mono text-xs font-semibold tabular-nums text-foreground">
              {vehicle.odometerKm.toLocaleString('en-IN')} km
            </dd>
          </div>

          <div>
            <dt className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              Insurance Policy
            </dt>
            <dd className="mt-0.5 text-xs font-medium text-foreground">
              {vehicle.insuranceProvider} &bull; {vehicle.insuranceExpiryLabel}
            </dd>
          </div>

          <div>
            <dt className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              RC Document
            </dt>
            <dd className="mt-0.5 flex flex-wrap items-center gap-2">
              {vehicle.rcVerified ? (
                <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                  <FileCheck className="size-3.5" aria-hidden="true" />
                  Verified
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => onToggleRcVerify(vehicle.id)}
                  className="inline-flex cursor-pointer items-center gap-1 rounded bg-amber-50 px-2 py-0.5 font-semibold text-amber-800 hover:bg-amber-100"
                >
                  <FileWarning className="size-3.5" aria-hidden="true" />
                  Verify RC
                </button>
              )}
            </dd>
          </div>

          <div>
            <dt className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              Next Service Due
            </dt>
            <dd className="mt-0.5 font-mono text-xs font-semibold tabular-nums text-foreground">
              {vehicle.nextServiceKm.toLocaleString('en-IN')} km
            </dd>
          </div>
        </dl>

        {/* Service Tracking & Inspection Tracking Buttons + Progress UI (Service Manager only) */}
        {canTrackService && (
        <div className="space-y-4 border-t border-border/80 pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                size="sm"
                variant={trackingTab === 'service' ? 'default' : 'outline'}
                onClick={() => setTrackingTab('service')}
                className={
                  trackingTab === 'service'
                    ? 'bg-[#175441] text-white hover:bg-[#114233]'
                    : ''
                }
              >
                <Wrench className="size-3.5" aria-hidden="true" />
                Service Tracking ({serviceProgress}%)
              </Button>
              <Button
                type="button"
                size="sm"
                variant={trackingTab === 'inspection' ? 'default' : 'outline'}
                onClick={() => setTrackingTab('inspection')}
                className={
                  trackingTab === 'inspection'
                    ? 'bg-[#175441] text-white hover:bg-[#114233]'
                    : ''
                }
              >
                <ClipboardCheck className="size-3.5" aria-hidden="true" />
                Inspection Tracking ({inspectionProgress}%)
              </Button>
            </div>
          </div>

          {trackingTab === 'service' ? (
            <div className="space-y-3 rounded-lg border border-border/80 bg-muted/25 p-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-bold text-foreground">
                    Live Workshop Service Progress
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    {completedStages} of {vehicle.serviceStages.length} stages
                    completed
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-[#175441]">
                    {serviceProgress}%
                  </span>
                  {completedStages < vehicle.serviceStages.length && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => onAdvanceServiceStage(vehicle.id)}
                      className="h-7 px-2.5 text-xs"
                    >
                      Advance Stage
                    </Button>
                  )}
                </div>
              </div>

              <Progress value={serviceProgress} />

              <ul className="space-y-2 pt-1">
                {vehicle.serviceStages.map((stage, idx) => (
                  <li
                    key={stage.id}
                    className="flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="flex items-center gap-2">
                      {stage.completed ? (
                        <CheckCircle2 className="size-4 shrink-0 text-[#175441]" />
                      ) : stage.active ? (
                        <Clock className="size-4 shrink-0 text-amber-600" />
                      ) : (
                        <span className="inline-flex size-4 shrink-0 items-center justify-center rounded-full border border-border text-[10px] text-muted-foreground">
                          {idx + 1}
                        </span>
                      )}
                      <span
                        className={cn(
                          stage.completed
                            ? 'font-medium text-foreground'
                            : stage.active
                              ? 'font-semibold text-amber-800'
                              : 'text-muted-foreground',
                        )}
                      >
                        {stage.label}
                      </span>
                    </div>
                    <Badge
                      variant={
                        stage.completed
                          ? 'success'
                          : stage.active
                            ? 'warning'
                            : 'secondary'
                      }
                      className="text-[10px]"
                    >
                      {stage.completed
                        ? 'Done'
                        : stage.active
                          ? 'In Progress'
                          : 'Pending'}
                    </Badge>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <div className="space-y-3 rounded-lg border border-border/80 bg-muted/25 p-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-bold text-foreground">
                    Multi-Point Vehicle Inspection Progress
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    {passedCheckpoints} of {vehicle.inspectionChecklist.length}{' '}
                    checkpoints passed (click item to toggle)
                  </p>
                </div>
                <span className="font-mono text-xs font-bold text-[#175441]">
                  {inspectionProgress}%
                </span>
              </div>

              <Progress value={inspectionProgress} />

              <div className="grid grid-cols-1 gap-2 pt-1 sm:grid-cols-2">
                {vehicle.inspectionChecklist.map((chk) => (
                  <button
                    key={chk.id}
                    type="button"
                    onClick={() => onToggleInspectionItem(vehicle.id, chk.id)}
                    className="flex cursor-pointer items-center justify-between gap-2 rounded-md border border-border bg-card px-2.5 py-2 text-left text-xs transition-colors hover:border-[#175441]/50"
                  >
                    <span className="flex items-center gap-1.5 truncate font-medium text-foreground">
                      {chk.status === 'Passed' ? (
                        <CheckCircle2 className="size-3.5 shrink-0 text-[#175441]" />
                      ) : chk.status === 'Attention' ? (
                        <AlertTriangle className="size-3.5 shrink-0 text-amber-600" />
                      ) : (
                        <Clock className="size-3.5 shrink-0 text-muted-foreground" />
                      )}
                      <span className="truncate">{chk.label}</span>
                    </span>
                    <Badge
                      variant={
                        chk.status === 'Passed'
                          ? 'success'
                          : chk.status === 'Attention'
                            ? 'warning'
                            : 'secondary'
                      }
                      className="shrink-0 text-[10px]"
                    >
                      {chk.status}
                    </Badge>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
        )}

      </CardContent>
    </Card>
  )
}

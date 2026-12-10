import {
  CheckCircle2,
  Circle,
  Pencil,
  Phone,
  Trash2,
  User,
} from 'lucide-react'
import {
  getSalePaymentVariant,
  getSaleStageVariant,
} from '@/components/vehicle-sales/vehicle-sale-badges'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { FieldLabel } from '@/components/ui/field'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'
import {
  VEHICLE_SALE_STAGES,
  type VehicleSaleItem,
  type VehicleSaleStage,
} from '@/types/vehicle-sales'

interface VehicleSaleDetailModalProps {
  sale: VehicleSaleItem | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onEdit: (sale: VehicleSaleItem) => void
  onDelete: (sale: VehicleSaleItem) => void
  onStageChange: (id: string, stage: VehicleSaleStage) => Promise<void>
  onToggleChecklist: (
    sale: VehicleSaleItem,
    field: 'pdiCompleted' | 'rtoRegistered',
  ) => Promise<void>
}

export function VehicleSaleDetailModal({
  sale,
  open,
  onOpenChange,
  onEdit,
  onDelete,
  onStageChange,
  onToggleChecklist,
}: VehicleSaleDetailModalProps) {
  if (!sale) return null

  const balanceDue = Math.max(0, sale.onRoadPrice - sale.bookingAmountPaid)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="max-w-3xl"
        onOpenAutoFocus={(e) => e.preventDefault()}
      >
        <DialogHeader>
          <div className="flex flex-wrap items-center gap-2 pr-6">
            <DialogTitle className="font-mono text-lg text-[#175441]">
              {sale.dealNumber}
            </DialogTitle>
            <Badge variant={getSaleStageVariant(sale.saleStage)}>
              {sale.saleStage}
            </Badge>
            <Badge variant={getSalePaymentVariant(sale.paymentStatus)}>
              {sale.paymentStatus}
            </Badge>
          </div>
          <DialogDescription>
            {sale.branchName} &bull; Booked {sale.saleDate}
            {sale.expectedDeliveryDate
              ? ` · Delivery ${sale.expectedDeliveryDate}`
              : ''}
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-4">
          <Card className="border-border/80 bg-muted/15 shadow-none">
            <CardContent className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1 text-xs">
                <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                  Buyer Details
                </span>
                <div className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
                  <User className="size-3.5 text-[#175441]" />
                  <span>{sale.customerName}</span>
                </div>
                <div className="flex items-center gap-1.5 text-muted-foreground">
                  <Phone className="size-3.5" />
                  <span>{sale.customerPhone}</span>
                </div>
                {sale.customerEmail && (
                  <span className="text-muted-foreground">
                    {sale.customerEmail}
                  </span>
                )}
              </div>

              <div className="flex flex-col gap-1 text-xs">
                <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                  Vehicle &amp; Allotment
                </span>
                <div className="text-sm font-semibold text-foreground">
                  {sale.vehicleMake} {sale.vehicleModel}
                  {sale.variant ? ` · ${sale.variant}` : ''}
                </div>
                <div className="text-muted-foreground">
                  {sale.color ? `${sale.color} · ` : ''}
                  {sale.fuelType} · {sale.transmission}
                </div>
                <div className="font-mono text-[11px] text-muted-foreground">
                  VIN: {sale.vin || 'Pending allotment'}
                  {sale.engineNumber ? ` · Eng: ${sale.engineNumber}` : ''}
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-border/80 shadow-none">
            <CardHeader className="px-4 py-3">
              <CardTitle className="text-sm font-semibold">
                On-Road Price Breakdown
              </CardTitle>
            </CardHeader>
            <Separator />
            <CardContent className="flex flex-col gap-2 p-4 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Ex-Showroom Price</span>
                <span className="tabular-nums font-medium">
                  ₹{sale.exShowroomPrice.toLocaleString('en-IN')}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">
                  RTO &amp; Road Tax
                </span>
                <span className="tabular-nums font-medium">
                  ₹{sale.rtoAndRoadTax.toLocaleString('en-IN')}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Insurance</span>
                <span className="tabular-nums font-medium">
                  ₹{sale.insuranceAmount.toLocaleString('en-IN')}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Accessories</span>
                <span className="tabular-nums font-medium">
                  ₹{sale.accessoriesAmount.toLocaleString('en-IN')}
                </span>
              </div>
              {sale.discountAmount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Discount</span>
                  <span className="tabular-nums font-medium">
                    -₹{sale.discountAmount.toLocaleString('en-IN')}
                  </span>
                </div>
              )}
              <Separator className="my-1" />
              <div className="flex justify-between font-bold text-[#175441]">
                <span>Total On-Road Price</span>
                <span className="tabular-nums">
                  ₹{sale.onRoadPrice.toLocaleString('en-IN')}
                </span>
              </div>
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>
                  Paid ({sale.financeType}
                  {sale.financierName ? ` · ${sale.financierName}` : ''})
                </span>
                <span className="tabular-nums font-semibold text-foreground">
                  ₹{sale.bookingAmountPaid.toLocaleString('en-IN')}
                </span>
              </div>
              <div className="flex justify-between text-xs font-semibold">
                <span className="text-muted-foreground">Balance Due</span>
                <span className="tabular-nums text-foreground">
                  ₹{balanceDue.toLocaleString('en-IN')}
                </span>
              </div>
            </CardContent>
          </Card>

          {/* Delivery Compliance Checklist */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => void onToggleChecklist(sale, 'pdiCompleted')}
              className="h-auto justify-start gap-2.5 px-4 py-3 text-left"
            >
              {sale.pdiCompleted ? (
                <CheckCircle2 className="size-4 text-emerald-600" />
              ) : (
                <Circle className="size-4 text-muted-foreground" />
              )}
              <div>
                <div className="text-xs font-semibold">
                  Pre-Delivery Inspection (PDI)
                </div>
                <div className="text-[11px] text-muted-foreground">
                  {sale.pdiCompleted ? 'Completed' : 'Pending inspection'}
                </div>
              </div>
            </Button>

            <Button
              type="button"
              variant="outline"
              onClick={() => void onToggleChecklist(sale, 'rtoRegistered')}
              className="h-auto justify-start gap-2.5 px-4 py-3 text-left"
            >
              {sale.rtoRegistered ? (
                <CheckCircle2 className="size-4 text-emerald-600" />
              ) : (
                <Circle className="size-4 text-muted-foreground" />
              )}
              <div>
                <div className="text-xs font-semibold">
                  RTO Registration &amp; Plates
                </div>
                <div className="text-[11px] text-muted-foreground">
                  {sale.rtoRegistered ? 'Registered' : 'Pending registration'}
                </div>
              </div>
            </Button>
          </div>

          <Card className="border-border/70 bg-muted/15 shadow-none">
            <CardContent className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
              <FieldLabel htmlFor="vs-detail-stage">
                Update Deal Stage
              </FieldLabel>
              <Select
                value={sale.saleStage}
                onValueChange={(val) =>
                  void onStageChange(sale.id, val as VehicleSaleStage)
                }
              >
                <SelectTrigger id="vs-detail-stage" className="h-9 w-48 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {VEHICLE_SALE_STAGES.map((st) => (
                    <SelectItem key={st} value={st}>
                      {st}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </CardContent>
          </Card>
        </div>

        <DialogFooter className="sm:justify-between">
          <Button
            type="button"
            variant="outline"
            onClick={() => onDelete(sale)}
            className="text-destructive hover:bg-destructive/10 hover:text-destructive"
          >
            <Trash2 className="size-4" />
            Delete Deal
          </Button>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Close
            </Button>
            <Button
              type="button"
              onClick={() => {
                onOpenChange(false)
                onEdit(sale)
              }}
              className="bg-[#175441] text-white hover:bg-[#114233]"
            >
              <Pencil className="size-4" />
              Edit Deal
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

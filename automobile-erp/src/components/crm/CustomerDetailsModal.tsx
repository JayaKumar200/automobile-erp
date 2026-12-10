import {
  Calendar,
  CarFront,
  Mail,
  MapPin,
  Pencil,
  Phone,
  User,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Separator } from '@/components/ui/separator'
import type {
  CustomerRecord,
  CustomerStatus,
  LeadStatus,
} from '@/types/crm'

interface CustomerDetailsModalProps {
  customer: CustomerRecord | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onEdit: (customer: CustomerRecord) => void
}

function getStatusVariant(status: CustomerStatus) {
  switch (status) {
    case 'VIP':
      return 'info'
    case 'Active':
      return 'success'
    case 'Inactive':
      return 'secondary'
  }
}

function getLeadStatusVariant(status: LeadStatus) {
  switch (status) {
    case 'Follow Up':
      return 'warning'
    case 'Converted':
      return 'success'
    case 'Cancelled':
      return 'destructive'
  }
}

export function CustomerDetailsModal({
  customer,
  open,
  onOpenChange,
  onEdit,
}: CustomerDetailsModalProps) {
  if (!customer) return null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <div className="flex flex-wrap items-center gap-2.5 pr-6">
            <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-[#175441] text-sm font-bold text-white">
              {customer.name
                .split(' ')
                .map((part) => part[0])
                .join('')
                .slice(0, 2)
                .toUpperCase()}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <DialogTitle className="truncate">{customer.name}</DialogTitle>
                <Badge variant={getStatusVariant(customer.status)}>
                  {customer.status}
                </Badge>
                <Badge
                  variant={getLeadStatusVariant(
                    customer.leadStatus ?? 'Follow Up',
                  )}
                >
                  {customer.leadStatus ?? 'Follow Up'}
                </Badge>
              </div>
              <DialogDescription className="mt-0.5 text-xs">
                {customer.id} &bull; {customer.gender}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <Separator />

        <div className="space-y-4 text-sm">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <DetailRow
              icon={<Phone className="size-4 text-[#175441]" />}
              label="Mobile Number"
              value={customer.mobile}
            />
            <DetailRow
              icon={<Phone className="size-4 text-muted-foreground" />}
              label="Alternative Number"
              value={customer.alternateMobile || 'Not provided'}
            />
            <DetailRow
              icon={<Mail className="size-4 text-[#175441]" />}
              label="Email Address"
              value={customer.email}
            />
            <DetailRow
              icon={<User className="size-4 text-[#175441]" />}
              label="Gender"
              value={customer.gender}
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-lg border border-border/80 bg-muted/25 p-3.5">
              <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
                <MapPin className="size-3.5 text-[#175441]" />
                <span>Address Information</span>
              </div>
              <p className="text-sm font-medium text-foreground">{customer.address}</p>
              <p className="mt-1 text-xs text-muted-foreground">
                {customer.city}, {customer.country} &mdash; Pincode:{' '}
                <strong className="text-foreground">{customer.pincode}</strong>
              </p>
            </div>

            <div className="rounded-lg border border-border/80 bg-muted/25 p-3.5">
              <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
                <MapPin className="size-3.5 text-[#175441]" />
                <span>Billing Address</span>
              </div>
              <p className="text-sm font-medium text-foreground">
                {customer.billingAddress}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {customer.billingCity}, {customer.billingCountry} &mdash; Pincode:{' '}
                <strong className="text-foreground">{customer.billingPincode}</strong>
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 rounded-lg border border-border/70 bg-card p-3">
            <div className="flex items-center gap-2">
              <CarFront className="size-4 text-[#175441]" />
              <div>
                <p className="text-[11px] text-muted-foreground">Registered Vehicles</p>
                <p className="text-sm font-bold text-foreground">
                  {customer.vehiclesCount}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Calendar className="size-4 text-[#175441]" />
              <div>
                <p className="text-[11px] text-muted-foreground">Last Service Visit</p>
                <p className="text-sm font-bold text-foreground">
                  {customer.lastVisit}
                </p>
              </div>
            </div>
          </div>
        </div>

        <DialogFooter>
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
              onEdit(customer)
            }}
            className="bg-[#175441] text-white hover:bg-[#114233]"
          >
            <Pencil className="size-4" aria-hidden="true" />
            Edit Customer
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function DetailRow({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode
  label: string
  value: string
}) {
  return (
    <div className="flex items-start gap-2.5 rounded-lg border border-border/70 bg-card p-2.5">
      <span className="mt-0.5 shrink-0">{icon}</span>
      <div className="min-w-0">
        <p className="text-[11px] font-medium text-muted-foreground">{label}</p>
        <p className="truncate text-xs font-semibold text-foreground">{value}</p>
      </div>
    </div>
  )
}

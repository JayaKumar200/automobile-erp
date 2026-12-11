import { CalendarPlus, Eye, Pencil } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  LEAD_STATUSES,
  type CustomerRecord,
  type CustomerStatus,
  type LeadStatus,
} from '@/types/crm'

interface CustomersTableProps {
  customers: CustomerRecord[]
  completedLeadIds?: Set<string>
  onViewCustomer: (customer: CustomerRecord) => void
  onEditCustomer: (customer: CustomerRecord) => void
  onLeadStatusChange?: (customerId: string, leadStatus: LeadStatus) => void
  onBookAppointment?: (customer: CustomerRecord) => void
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

export function CustomersTable({
  customers,
  completedLeadIds,
  onViewCustomer,
  onEditCustomer,
  onLeadStatusChange,
  onBookAppointment,
}: CustomersTableProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Lead / Contact</TableHead>
          <TableHead>Tier</TableHead>
          <TableHead>Lead Status</TableHead>
          <TableHead>Mobile</TableHead>
          <TableHead className="hidden md:table-cell">Email &amp; Gender</TableHead>
          <TableHead className="hidden lg:table-cell">Address</TableHead>
          <TableHead className="text-right">Actions</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {customers.length === 0 ? (
          <TableRow>
            <TableCell
              colSpan={7}
              className="py-10 text-center text-sm text-muted-foreground"
            >
              No leads match the selected filters.
            </TableCell>
          </TableRow>
        ) : (
          customers.map((customer) => {
            const leadStatus: LeadStatus = customer.leadStatus ?? 'Follow Up'
            return (
              <TableRow
                key={customer.id}
                onClick={() => onViewCustomer(customer)}
                className="cursor-pointer"
              >
                <TableCell>
                  <div className="font-semibold text-foreground">
                    {customer.name}
                  </div>
                  <div className="font-mono text-xs font-medium text-primary">
                    {customer.id}
                  </div>
                </TableCell>
                <TableCell className="whitespace-nowrap">
                  <Badge variant={getStatusVariant(customer.status)}>
                    {customer.status}
                  </Badge>
                </TableCell>
                <TableCell className="whitespace-nowrap">
                  <Badge variant={getLeadStatusVariant(leadStatus)}>
                    {leadStatus}
                  </Badge>
                </TableCell>
                <TableCell className="whitespace-nowrap">
                  <div className="font-medium tabular-nums text-foreground">
                    {customer.mobile}
                  </div>
                  {customer.alternateMobile && (
                    <div className="text-xs tabular-nums text-muted-foreground">
                      Alt: {customer.alternateMobile}
                    </div>
                  )}
                </TableCell>
                <TableCell className="hidden md:table-cell">
                  <div className="text-foreground">{customer.email}</div>
                  <div className="text-xs text-muted-foreground">
                    {customer.gender}
                  </div>
                </TableCell>
                <TableCell className="hidden lg:table-cell">
                  <div className="max-w-[230px] truncate text-foreground">
                    {customer.city}, {customer.country}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    Pin: {customer.pincode}
                  </div>
                </TableCell>
                <TableCell
                  className="whitespace-nowrap text-right"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="inline-flex items-center gap-1.5">
                    {onLeadStatusChange &&
                      (completedLeadIds?.has(customer.id) ||
                        leadStatus !== 'Follow Up') && (
                        <Select
                          value={leadStatus}
                          onValueChange={(val) =>
                            onLeadStatusChange(customer.id, val as LeadStatus)
                          }
                        >
                          <SelectTrigger
                            aria-label={`Change lead status for ${customer.name}`}
                            className="h-8 w-32 text-xs"
                          >
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {LEAD_STATUSES.map((st) => (
                              <SelectItem key={st} value={st}>
                                {st}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}

                    {onBookAppointment && leadStatus === 'Follow Up' && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={`Book appointment for ${customer.name}`}
                        title="Book Appointment"
                        onClick={(e) => {
                          e.stopPropagation()
                          onBookAppointment(customer)
                        }}
                        className="size-8 text-[#175441] hover:bg-[#175441]/10 hover:text-[#175441]"
                      >
                        <CalendarPlus className="size-4" />
                      </Button>
                    )}
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={`View ${customer.name}`}
                      title="View Lead"
                      onClick={(e) => {
                        e.stopPropagation()
                        onViewCustomer(customer)
                      }}
                      className="size-8 text-muted-foreground hover:text-primary"
                    >
                      <Eye className="size-4" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={`Edit ${customer.name}`}
                      onClick={(e) => {
                        e.stopPropagation()
                        onEditCustomer(customer)
                      }}
                      className="size-8 text-muted-foreground hover:text-primary"
                    >
                      <Pencil className="size-4" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            )
          })
        )}
      </TableBody>
    </Table>
  )
}

import { Eye, Pencil } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import type { CustomerRecord, CustomerStatus } from '@/types/crm'

interface CustomersTableProps {
  customers: CustomerRecord[]
  onViewCustomer: (customer: CustomerRecord) => void
  onEditCustomer: (customer: CustomerRecord) => void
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

export function CustomersTable({
  customers,
  onViewCustomer,
  onEditCustomer,
}: CustomersTableProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Customer</TableHead>
          <TableHead>Status</TableHead>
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
              colSpan={6}
              className="py-10 text-center text-sm text-muted-foreground"
            >
              No customers match the selected filters.
            </TableCell>
          </TableRow>
        ) : (
          customers.map((customer) => (
            <TableRow
              key={customer.id}
              onClick={() => onViewCustomer(customer)}
              className="cursor-pointer"
            >
              <TableCell>
                <div className="font-semibold text-foreground">
                  {customer.name}
                </div>
                <div className="text-xs text-primary font-medium">
                  {customer.id}
                </div>
              </TableCell>
              <TableCell className="whitespace-nowrap">
                <Badge variant={getStatusVariant(customer.status)}>
                  {customer.status}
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
              <TableCell className="whitespace-nowrap text-right">
                <div className="inline-flex items-center gap-1">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={`View ${customer.name}`}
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
          ))
        )}
      </TableBody>
    </Table>
  )
}

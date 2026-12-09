import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import type { JobCardRecord, JobCardStatus } from '@/types/dashboard'

interface RecentJobCardsCardProps {
  records: JobCardRecord[]
  searchQuery?: string
  onViewAll?: () => void
}

function getStatusVariant(status: JobCardStatus) {
  switch (status) {
    case 'In Service':
      return 'info'
    case 'Pending Approval':
      return 'warning'
    case 'Completed':
      return 'success'
  }
}

export function RecentJobCardsCard({
  records,
  searchQuery = '',
  onViewAll,
}: RecentJobCardsCardProps) {
  const query = searchQuery.trim().toLowerCase()
  const filtered = query
    ? records.filter(
        (item) =>
          item.id.toLowerCase().includes(query) ||
          item.vehicle.toLowerCase().includes(query) ||
          item.customer.toLowerCase().includes(query),
      )
    : records

  return (
    <Card className="border-border/80">
      <CardHeader className="flex flex-row items-center justify-between gap-2 pb-3">
        <CardTitle className="text-base font-bold text-foreground">
          Recent Job Cards
        </CardTitle>
        {onViewAll && (
          <Button
            type="button"
            variant="link"
            size="sm"
            onClick={onViewAll}
            className="h-auto p-0 text-xs font-semibold text-primary"
          >
            View All
          </Button>
        )}
      </CardHeader>

      <CardContent className="px-4 pb-5 sm:px-6">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Job Card</TableHead>
              <TableHead>Vehicle &amp; Customer</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Estimate</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={4}
                  className="py-8 text-center text-sm text-muted-foreground"
                >
                  {query
                    ? `No job cards match "${searchQuery}".`
                    : 'No job cards recorded yet.'}
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((job) => (
                <TableRow key={job.id}>
                  <TableCell className="whitespace-nowrap font-semibold text-primary">
                    {job.id}
                  </TableCell>
                  <TableCell>
                    <span className="font-medium text-foreground">
                      {job.vehicle}
                    </span>{' '}
                    <span className="text-muted-foreground">&bull; {job.customer}</span>
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    <Badge variant={getStatusVariant(job.status)}>
                      {job.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-right font-semibold tabular-nums text-foreground">
                    ₹{job.estimateInr.toLocaleString('en-IN')}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import type { AppointmentRecord, AppointmentStatus } from '@/types/dashboard'

interface TodaysAppointmentsCardProps {
  appointments: AppointmentRecord[]
  onOpenSchedule?: () => void
}

function getStatusVariant(status: AppointmentStatus) {
  switch (status) {
    case 'Arrived':
      return 'success'
    case 'Confirmed':
      return 'info'
    case 'Requested':
      return 'secondary'
  }
}

export function TodaysAppointmentsCard({
  appointments,
  onOpenSchedule,
}: TodaysAppointmentsCardProps) {
  return (
    <Card className="border-border/80">
      <CardHeader className="flex flex-row items-center justify-between gap-2 pb-3">
        <CardTitle className="text-base font-bold text-foreground">
          Today&apos;s Appointments
        </CardTitle>
        {onOpenSchedule && (
          <Button
            type="button"
            variant="link"
            size="sm"
            onClick={onOpenSchedule}
            className="h-auto p-0 text-xs font-semibold text-primary"
          >
            Schedule
          </Button>
        )}
      </CardHeader>

      <CardContent className="space-y-3">
        {appointments.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            No scheduled services or requests yet.
          </p>
        ) : (
          appointments.map((apt) => (
            <div
              key={apt.id}
              className="flex items-center justify-between gap-3 rounded-lg border border-border/70 bg-muted/25 px-3.5 py-3"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-foreground">
                  {apt.time} &bull; {apt.vehicle}
                </p>
                <p className="truncate text-xs text-muted-foreground">
                  {apt.customer} &bull; {apt.serviceNote}
                </p>
              </div>
              <Badge variant={getStatusVariant(apt.status)} className="shrink-0">
                {apt.status}
              </Badge>
            </div>
          ))
        )}
      </CardContent>
    </Card>
  )
}

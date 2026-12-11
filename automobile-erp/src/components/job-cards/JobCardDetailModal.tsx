import {
  Calendar,
  CarFront,
  CheckCircle2,
  Circle,
  Pencil,
  Phone,
  Trash2,
  User,
  Wrench,
} from 'lucide-react'
import {
  getJobCardPriorityVariant,
  getJobCardStatusVariant,
} from '@/components/job-cards/job-card-badges'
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
import { Progress } from '@/components/ui/progress'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'
import {
  JOB_CARD_STATUSES,
  type JobCardItem,
  type JobCardWorkflowStatus,
} from '@/types/job-cards'

interface JobCardDetailModalProps {
  jobCard: JobCardItem | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onEdit: (jobCard: JobCardItem) => void
  onDelete: (jobCard: JobCardItem) => void
  onStatusChange: (id: string, status: JobCardWorkflowStatus) => Promise<void>
  onToggleTask: (jobCard: JobCardItem, taskId: string) => Promise<void>
}

export function JobCardDetailModal({
  jobCard,
  open,
  onOpenChange,
  onEdit,
  onDelete,
  onStatusChange,
  onToggleTask,
}: JobCardDetailModalProps) {
  if (!jobCard) return null

  const completedTasks = jobCard.tasks.filter((t) => t.completed).length
  const totalTasks = jobCard.tasks.length
  const completionPct =
    totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <div className="flex flex-wrap items-center gap-2 pr-6">
            <DialogTitle className="font-mono text-lg text-[#175441]">
              {jobCard.jobCardNumber}
            </DialogTitle>
            <Badge variant={getJobCardStatusVariant(jobCard.status)}>
              {jobCard.status}
            </Badge>
            <Badge variant={getJobCardPriorityVariant(jobCard.priority)}>
              {jobCard.priority}
            </Badge>
          </div>
          <DialogDescription>
            {jobCard.branchName} &bull; Check-in {jobCard.checkInDate}
            {jobCard.promisedDeliveryDate
              ? ` · Promised ${jobCard.promisedDeliveryDate}`
              : ''}
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-4">
          {/* Customer & Vehicle Group */}
          <Card className="border-border/80 bg-muted/15 shadow-none">
            <CardContent className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1 text-xs">
                <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                  Customer
                </span>
                <div className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
                  <User
                    className="size-3.5 text-[#175441]"
                    aria-hidden="true"
                  />
                  <span>{jobCard.customerName}</span>
                </div>
                <div className="flex items-center gap-1.5 text-muted-foreground">
                  <Phone className="size-3.5" aria-hidden="true" />
                  <span>{jobCard.customerPhone}</span>
                </div>
                {jobCard.customerEmail && (
                  <div className="text-muted-foreground">
                    {jobCard.customerEmail}
                  </div>
                )}
                {(jobCard.billingAddress ||
                  jobCard.billingCity ||
                  jobCard.billingCountry ||
                  jobCard.billingPincode ||
                  jobCard.customerGstin) && (
                  <div className="mt-2 border-t border-border/70 pt-2 text-muted-foreground">
                    <div className="font-semibold text-foreground">
                      Billing Details
                    </div>
                    <div>
                      {[
                        jobCard.billingAddress,
                        jobCard.billingCity,
                        jobCard.billingCountry,
                        jobCard.billingPincode,
                      ]
                        .filter(Boolean)
                        .join(', ') || 'Address not provided'}
                    </div>
                    {jobCard.customerGstin && (
                      <div>GSTIN: {jobCard.customerGstin}</div>
                    )}
                  </div>
                )}
              </div>

              <div className="flex flex-col gap-1 text-xs">
                <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                  Vehicle
                </span>
                <div className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
                  <CarFront
                    className="size-3.5 text-[#175441]"
                    aria-hidden="true"
                  />
                  <span>
                    {jobCard.vehicleRegNo} &bull; {jobCard.vehicleModel}
                  </span>
                </div>
                <div className="text-muted-foreground">
                  {jobCard.fuelType} &bull;{' '}
                  {jobCard.odometerKm.toLocaleString('en-IN')} km &bull; Fuel{' '}
                  {jobCard.fuelLevel}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Bay & Assignment Group */}
          <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-3">
            <Card className="border-border/70 shadow-none">
              <CardContent className="p-3">
                <div className="text-[11px] font-semibold uppercase text-muted-foreground">
                  Service Bay
                </div>
                <div className="mt-1 font-medium text-foreground">
                  {jobCard.serviceBay || 'Unassigned'}
                </div>
              </CardContent>
            </Card>
            <Card className="border-border/70 shadow-none">
              <CardContent className="p-3">
                <div className="text-[11px] font-semibold uppercase text-muted-foreground">
                  Technician
                </div>
                <div className="mt-1 flex items-center gap-1.5 font-medium text-foreground">
                  <Wrench
                    className="size-3.5 text-[#175441]"
                    aria-hidden="true"
                  />
                  <span>{jobCard.assignedTechnician || 'Unassigned'}</span>
                </div>
              </CardContent>
            </Card>
            <Card className="border-border/70 shadow-none">
              <CardContent className="p-3">
                <div className="text-[11px] font-semibold uppercase text-muted-foreground">
                  Advisor
                </div>
                <div className="mt-1 flex items-center gap-1.5 font-medium text-foreground">
                  <Calendar
                    className="size-3.5 text-[#175441]"
                    aria-hidden="true"
                  />
                  <span>{jobCard.serviceAdvisor || 'Not specified'}</span>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Complaints & Notes Group */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Card className="border-border/70 shadow-none">
              <CardContent className="p-3">
                <div className="text-[11px] font-semibold uppercase text-muted-foreground">
                  Reported Complaints
                </div>
                <p className="mt-1.5 whitespace-pre-wrap text-sm text-foreground">
                  {jobCard.complaints}
                </p>
              </CardContent>
            </Card>
            <Card className="border-border/70 shadow-none">
              <CardContent className="p-3">
                <div className="text-[11px] font-semibold uppercase text-muted-foreground">
                  Advisor Notes
                </div>
                <p className="mt-1.5 whitespace-pre-wrap text-sm text-muted-foreground">
                  {jobCard.advisorNotes || 'No inspection remarks added.'}
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Tasks Progress Group */}
          <Card className="border-border/80 shadow-none">
            <CardHeader className="px-4 py-3">
              <div className="flex items-center justify-between text-xs">
                <CardTitle className="text-sm font-semibold">
                  Workshop Tasks ({completedTasks}/{totalTasks} completed)
                </CardTitle>
                <span className="font-semibold text-[#175441]">
                  {completionPct}%
                </span>
              </div>
              <Progress value={completionPct} className="mt-2 h-2" />
            </CardHeader>
            <Separator />
            <CardContent className="p-4">
              {jobCard.tasks.length === 0 ? (
                <p className="py-3 text-center text-xs text-muted-foreground">
                  No tasks or spare parts added yet.
                </p>
              ) : (
                <div className="flex flex-col gap-2">
                  {jobCard.tasks.map((task) => {
                    const lineTotal = task.quantity * task.unitCost
                    return (
                      <Button
                        key={task.id}
                        type="button"
                        variant="outline"
                        onClick={() => onToggleTask(jobCard, task.id)}
                        className="h-auto justify-between gap-3 px-3 py-2 text-left text-xs font-normal"
                      >
                        <div className="flex items-center gap-2.5">
                          {task.completed ? (
                            <CheckCircle2
                              className="size-4 shrink-0 text-emerald-600"
                              aria-hidden="true"
                            />
                          ) : (
                            <Circle
                              className="size-4 shrink-0 text-muted-foreground"
                              aria-hidden="true"
                            />
                          )}
                          <div>
                            <div
                              className={
                                task.completed
                                  ? 'font-medium text-muted-foreground line-through'
                                  : 'font-medium text-foreground'
                              }
                            >
                              {task.title}
                            </div>
                            <div className="text-[11px] text-muted-foreground">
                              {task.category} &bull; Qty {task.quantity} &times;
                              ₹{task.unitCost.toLocaleString('en-IN')}
                            </div>
                          </div>
                        </div>
                        <span className="font-semibold tabular-nums text-foreground">
                          ₹{lineTotal.toLocaleString('en-IN')}
                        </span>
                      </Button>
                    )
                  })}
                </div>
              )}

              <Separator className="my-3" />

              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-muted-foreground">
                  Total Estimated Cost
                </span>
                <span className="text-base font-bold tabular-nums text-[#175441]">
                  ₹{jobCard.estimatedCost.toLocaleString('en-IN')}
                </span>
              </div>
            </CardContent>
          </Card>

          {/* Quick Status Update Group */}
          <Card className="border-border/70 bg-muted/15 shadow-none">
            <CardContent className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
              <FieldLabel htmlFor="detail-jc-status">
                Update Job Card Stage
              </FieldLabel>
              <Select
                value={jobCard.status}
                onValueChange={(val) =>
                  void onStatusChange(jobCard.id, val as JobCardWorkflowStatus)
                }
              >
                <SelectTrigger
                  id="detail-jc-status"
                  className="h-9 w-52 text-xs"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectLabel>Workflow Status</SelectLabel>
                    {JOB_CARD_STATUSES.map((s) => (
                      <SelectItem key={s} value={s}>
                        {s}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </CardContent>
          </Card>
        </div>

        <DialogFooter className="sm:justify-between">
          <Button
            type="button"
            variant="outline"
            onClick={() => onDelete(jobCard)}
            className="text-destructive hover:bg-destructive/10 hover:text-destructive"
          >
            <Trash2 className="size-4" aria-hidden="true" />
            Delete Job Card
          </Button>
          <div className="flex flex-col-reverse gap-2 sm:flex-row">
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
                onEdit(jobCard)
              }}
              className="bg-[#175441] text-white hover:bg-[#114233]"
            >
              <Pencil className="size-4" aria-hidden="true" />
              Edit Job Card
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

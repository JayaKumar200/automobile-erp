import { useState, type FormEvent } from 'react'
import {
  AlertCircle,
  CheckCircle2,
  Pencil,
  Plus,
  Trash2,
  Wrench,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'
import { Spinner } from '@/components/ui/spinner'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Textarea } from '@/components/ui/textarea'
import {
  BAY_STATUSES,
  BAY_TYPES,
  TECHNICIAN_SPECIALIZATIONS,
  TECHNICIAN_STATUSES,
  type BayStatus,
  type BayType,
  type TechnicianSpecialization,
  type TechnicianStatus,
  type WorkshopBayFormValues,
  type WorkshopBayItem,
  type WorkshopTechnicianFormValues,
  type WorkshopTechnicianItem,
} from '@/types/workshop'

interface WorkshopSetupSectionProps {
  bays: WorkshopBayItem[]
  technicians: WorkshopTechnicianItem[]
  availableBranches: string[]
  isLoading: boolean
  loadError: string | null
  onSaveBay: (
    values: WorkshopBayFormValues,
    existingId?: string,
  ) => Promise<void>
  onDeleteBay: (id: string) => Promise<void>
  onSaveTechnician: (
    values: WorkshopTechnicianFormValues,
    existingId?: string,
  ) => Promise<void>
  onDeleteTechnician: (id: string) => Promise<void>
}

function getBayStatusVariant(status: BayStatus) {
  switch (status) {
    case 'Active':
      return 'success'
    case 'Maintenance':
      return 'warning'
    case 'Inactive':
      return 'secondary'
  }
}

function getTechStatusVariant(status: TechnicianStatus) {
  switch (status) {
    case 'Available':
      return 'success'
    case 'Busy':
      return 'info'
    case 'Off Duty':
      return 'warning'
    case 'Inactive':
      return 'secondary'
  }
}

export function WorkshopSetupSection({
  bays,
  technicians,
  availableBranches,
  isLoading,
  loadError,
  onSaveBay,
  onDeleteBay,
  onSaveTechnician,
  onDeleteTechnician,
}: WorkshopSetupSectionProps) {
  const [notice, setNotice] = useState<string | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const [bayModalOpen, setBayModalOpen] = useState(false)
  const [editingBay, setEditingBay] = useState<WorkshopBayItem | null>(null)

  const [techModalOpen, setTechModalOpen] = useState(false)
  const [editingTech, setEditingTech] =
    useState<WorkshopTechnicianItem | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<
    | { kind: 'bay'; item: WorkshopBayItem }
    | { kind: 'tech'; item: WorkshopTechnicianItem }
    | null
  >(null)

  const confirmDelete = async () => {
    if (!deleteTarget) return
    setErrorMsg(null)
    try {
      if (deleteTarget.kind === 'bay') {
        await onDeleteBay(deleteTarget.item.id)
        setNotice(`Removed service bay "${deleteTarget.item.name}".`)
      } else {
        await onDeleteTechnician(deleteTarget.item.id)
        setNotice(`Removed technician "${deleteTarget.item.name}".`)
      }
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : deleteTarget.kind === 'bay'
            ? 'Failed to remove service bay.'
            : 'Failed to remove technician.'
      setErrorMsg(msg)
      throw err instanceof Error ? err : new Error(msg)
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-semibold tracking-tight text-foreground">
            Workshop Bays &amp; Technicians Master
          </h2>
          <p className="text-sm text-muted-foreground">
            Configure physical service bays and workshop floor mechanics (no
            login accounts required) for instant selection inside Job Cards.
          </p>
        </div>
      </div>

      {notice && (
        <div
          role="status"
          className="flex items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-900"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="size-4 text-emerald-700" />
            <span>{notice}</span>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setNotice(null)}
            className="h-7 px-2 text-xs text-emerald-800"
          >
            Dismiss
          </Button>
        </div>
      )}

      {(loadError || errorMsg) && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-2.5 text-sm text-destructive"
        >
          <AlertCircle className="size-4 shrink-0" />
          <span>{errorMsg || loadError}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        {/* Service Bays Master Card */}
        <Card className="border-border/80">
          <CardHeader className="flex flex-row items-center justify-between gap-3 pb-3">
            <div>
              <CardTitle className="text-base font-bold">Service Bays</CardTitle>
              <CardDescription>
                Lifts, inspection stalls, alignment bays, and EV stations.
              </CardDescription>
            </div>
            <Button
              type="button"
              size="sm"
              onClick={() => {
                setEditingBay(null)
                setErrorMsg(null)
                setBayModalOpen(true)
              }}
              className="bg-[#175441] text-white hover:bg-[#114233]"
            >
              <Plus className="size-4" aria-hidden="true" />
              Add Bay
            </Button>
          </CardHeader>
          <Separator />
          <CardContent className="p-4">
            {isLoading && bays.length === 0 ? (
              <div className="flex items-center justify-center gap-2 py-8 text-xs text-muted-foreground">
                <Spinner className="size-4 text-[#175441]" />
                <span>Loading service bays...</span>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Bay</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Branch</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {bays.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={5}
                        className="py-8 text-center text-xs text-muted-foreground"
                      >
                        No service bays configured yet. Click &ldquo;Add
                        Bay&rdquo; to set up bays like Bay 01 or Express Bay.
                      </TableCell>
                    </TableRow>
                  ) : (
                    bays.map((bay) => (
                      <TableRow key={bay.id}>
                        <TableCell className="font-semibold text-foreground">
                          {bay.name}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {bay.bayType}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {bay.branchName || 'All Branches'}
                        </TableCell>
                        <TableCell>
                          <Badge variant={getBayStatusVariant(bay.status)}>
                            {bay.status}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1">
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              onClick={() => {
                                setEditingBay(bay)
                                setBayModalOpen(true)
                              }}
                              aria-label={`Edit ${bay.name}`}
                              className="size-8"
                            >
                              <Pencil className="size-3.5" />
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              onClick={() =>
                                setDeleteTarget({ kind: 'bay', item: bay })
                              }
                              aria-label={`Delete ${bay.name}`}
                              className="size-8 text-muted-foreground hover:text-destructive"
                            >
                              <Trash2 className="size-3.5" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        {/* Technicians Master Card */}
        <Card className="border-border/80">
          <CardHeader className="flex flex-row items-center justify-between gap-3 pb-3">
            <div>
              <CardTitle className="flex items-center gap-2 text-base font-bold">
                <Wrench className="size-4 text-[#175441]" aria-hidden="true" />
                <span>Workshop Technicians</span>
              </CardTitle>
              <CardDescription>
                Mechanics and specialists assignable to job cards (no login).
              </CardDescription>
            </div>
            <Button
              type="button"
              size="sm"
              onClick={() => {
                setEditingTech(null)
                setErrorMsg(null)
                setTechModalOpen(true)
              }}
              className="bg-[#175441] text-white hover:bg-[#114233]"
            >
              <Plus className="size-4" aria-hidden="true" />
              Add Technician
            </Button>
          </CardHeader>
          <Separator />
          <CardContent className="p-4">
            {isLoading && technicians.length === 0 ? (
              <div className="flex items-center justify-center gap-2 py-8 text-xs text-muted-foreground">
                <Spinner className="size-4 text-[#175441]" />
                <span>Loading technicians...</span>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Technician</TableHead>
                    <TableHead>Specialization</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {technicians.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={4}
                        className="py-8 text-center text-xs text-muted-foreground"
                      >
                        No workshop technicians added yet. Add floor mechanics
                        here without creating ERP login accounts.
                      </TableCell>
                    </TableRow>
                  ) : (
                    technicians.map((tech) => (
                      <TableRow key={tech.id}>
                        <TableCell>
                          <div className="font-semibold text-foreground">
                            {tech.name}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {tech.employeeCode || 'Staff'}
                            {tech.phone ? ` · ${tech.phone}` : ''}
                          </div>
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          <div>{tech.specialization}</div>
                          {tech.branchName && (
                            <div className="text-[11px]">{tech.branchName}</div>
                          )}
                        </TableCell>
                        <TableCell>
                          <Badge variant={getTechStatusVariant(tech.status)}>
                            {tech.status}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1">
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              onClick={() => {
                                setEditingTech(tech)
                                setTechModalOpen(true)
                              }}
                              aria-label={`Edit ${tech.name}`}
                              className="size-8"
                            >
                              <Pencil className="size-3.5" />
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              onClick={() =>
                                setDeleteTarget({ kind: 'tech', item: tech })
                              }
                              aria-label={`Delete ${tech.name}`}
                              className="size-8 text-muted-foreground hover:text-destructive"
                            >
                              <Trash2 className="size-3.5" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Add / Edit Bay Dialog */}
      <BayFormDialog
        open={bayModalOpen}
        onOpenChange={setBayModalOpen}
        initialBay={editingBay}
        availableBranches={availableBranches}
        onSubmit={async (values, existingId) => {
          await onSaveBay(values, existingId)
          setNotice(
            existingId
              ? `Updated service bay "${values.name}".`
              : `Added service bay "${values.name}".`,
          )
        }}
      />

      {/* Add / Edit Technician Dialog */}
      <TechnicianFormDialog
        open={techModalOpen}
        onOpenChange={setTechModalOpen}
        initialTech={editingTech}
        availableBranches={availableBranches}
        onSubmit={async (values, existingId) => {
          await onSaveTechnician(values, existingId)
          setNotice(
            existingId
              ? `Updated technician "${values.name}".`
              : `Added technician "${values.name}".`,
          )
        }}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null)
        }}
        title={
          deleteTarget?.kind === 'bay'
            ? 'Delete Service Bay?'
            : 'Delete Workshop Technician?'
        }
        description={
          deleteTarget
            ? `Are you sure you want to remove "${deleteTarget.item.name}" from workshop master data?`
            : ''
        }
        confirmLabel={
          deleteTarget?.kind === 'bay' ? 'Delete Bay' : 'Delete Technician'
        }
        variant="destructive"
        icon="delete"
        onConfirm={confirmDelete}
      />
    </div>
  )
}

function BayFormDialog({
  open,
  onOpenChange,
  initialBay,
  availableBranches,
  onSubmit,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  initialBay: WorkshopBayItem | null
  availableBranches: string[]
  onSubmit: (values: WorkshopBayFormValues, existingId?: string) => Promise<void>
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        {open && (
          <BayFormBody
            key={initialBay?.id ?? 'new-bay'}
            initialBay={initialBay}
            availableBranches={availableBranches}
            onClose={() => onOpenChange(false)}
            onSubmit={onSubmit}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}

function BayFormBody({
  initialBay,
  availableBranches,
  onClose,
  onSubmit,
}: {
  initialBay: WorkshopBayItem | null
  availableBranches: string[]
  onClose: () => void
  onSubmit: (values: WorkshopBayFormValues, existingId?: string) => Promise<void>
}) {
  const [name, setName] = useState(initialBay?.name ?? '')
  const [bayType, setBayType] = useState<BayType>(
    initialBay?.bayType ?? 'General Service',
  )
  const [branchName, setBranchName] = useState(
    initialBay?.branchName ?? availableBranches[0] ?? '',
  )
  const [status, setStatus] = useState<BayStatus>(
    initialBay?.status ?? 'Active',
  )
  const [notes, setNotes] = useState(initialBay?.notes ?? '')
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!name.trim() || name.trim().length < 2) {
      setError('Service bay name is required (min 2 characters).')
      return
    }
    setSaving(true)
    setError(null)
    try {
      await onSubmit(
        {
          name: name.trim(),
          bayType,
          branchName: branchName.trim(),
          status,
          notes: notes.trim(),
        },
        initialBay?.id,
      )
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save bay.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>
          {initialBay ? `Edit ${initialBay.name}` : 'Add Service Bay'}
        </DialogTitle>
        <DialogDescription>
          Define a workshop bay or lift for job card assignment.
        </DialogDescription>
      </DialogHeader>
      <form onSubmit={handleSubmit} noValidate>
        <FieldGroup>
          {error && <FieldError>{error}</FieldError>}
          <Field>
            <FieldLabel htmlFor="bay-name">Bay Name / Number *</FieldLabel>
            <Input
              id="bay-name"
              value={name}
              onChange={(e) => {
                setName(e.target.value)
                setError(null)
              }}
              placeholder="e.g. Bay 01"
              aria-invalid={Boolean(error)}
            />
          </Field>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="bay-type">Bay Type</FieldLabel>
              <Select
                value={bayType}
                onValueChange={(v) => setBayType(v as BayType)}
              >
                <SelectTrigger id="bay-type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {BAY_TYPES.map((t) => (
                    <SelectItem key={t} value={t}>
                      {t}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field>
              <FieldLabel htmlFor="bay-status">Status</FieldLabel>
              <Select
                value={status}
                onValueChange={(v) => setStatus(v as BayStatus)}
              >
                <SelectTrigger id="bay-status">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {BAY_STATUSES.map((s) => (
                    <SelectItem key={s} value={s}>
                      {s}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          </div>
          <Field>
            <FieldLabel htmlFor="bay-branch">Branch (Optional)</FieldLabel>
            <Input
              id="bay-branch"
              value={branchName}
              onChange={(e) => setBranchName(e.target.value)}
              placeholder="Branch name"
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="bay-notes">Equipment / Notes</FieldLabel>
            <Textarea
              id="bay-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Two-post hydraulic lift, 4-ton capacity"
            />
          </Field>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={saving}
              className="bg-[#175441] text-white hover:bg-[#114233]"
            >
              {saving && <Spinner className="mr-1.5 size-4" />}
              {initialBay ? 'Save Bay' : 'Add Bay'}
            </Button>
          </DialogFooter>
        </FieldGroup>
      </form>
    </>
  )
}

function TechnicianFormDialog({
  open,
  onOpenChange,
  initialTech,
  availableBranches,
  onSubmit,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  initialTech: WorkshopTechnicianItem | null
  availableBranches: string[]
  onSubmit: (
    values: WorkshopTechnicianFormValues,
    existingId?: string,
  ) => Promise<void>
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        {open && (
          <TechnicianFormBody
            key={initialTech?.id ?? 'new-tech'}
            initialTech={initialTech}
            availableBranches={availableBranches}
            onClose={() => onOpenChange(false)}
            onSubmit={onSubmit}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}

function TechnicianFormBody({
  initialTech,
  availableBranches,
  onClose,
  onSubmit,
}: {
  initialTech: WorkshopTechnicianItem | null
  availableBranches: string[]
  onClose: () => void
  onSubmit: (
    values: WorkshopTechnicianFormValues,
    existingId?: string,
  ) => Promise<void>
}) {
  const [name, setName] = useState(initialTech?.name ?? '')
  const [employeeCode, setEmployeeCode] = useState(
    initialTech?.employeeCode ?? '',
  )
  const [phone, setPhone] = useState(initialTech?.phone ?? '')
  const [specialization, setSpecialization] = useState<TechnicianSpecialization>(
    initialTech?.specialization ?? 'General Service',
  )
  const [branchName, setBranchName] = useState(
    initialTech?.branchName ?? availableBranches[0] ?? '',
  )
  const [status, setStatus] = useState<TechnicianStatus>(
    initialTech?.status ?? 'Available',
  )
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!name.trim() || name.trim().length < 2) {
      setError('Technician name is required (min 2 characters).')
      return
    }
    if (phone.trim()) {
      const digits = phone.replace(/\D/g, '')
      if (digits.length < 10 || digits.length > 15) {
        setError('Enter a valid 10 to 15 digit phone number.')
        return
      }
    }

    setSaving(true)
    setError(null)
    try {
      await onSubmit(
        {
          name: name.trim(),
          employeeCode: employeeCode.trim().toUpperCase(),
          phone: phone.trim(),
          specialization,
          branchName: branchName.trim(),
          status,
        },
        initialTech?.id,
      )
      onClose()
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to save technician.',
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>
          {initialTech ? `Edit ${initialTech.name}` : 'Add Workshop Technician'}
        </DialogTitle>
        <DialogDescription>
          Register a workshop mechanic or specialist without creating an ERP
          login account.
        </DialogDescription>
      </DialogHeader>
      <form onSubmit={handleSubmit} noValidate>
        <FieldGroup>
          {error && <FieldError>{error}</FieldError>}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="tech-name">Technician Name *</FieldLabel>
              <Input
                id="tech-name"
                value={name}
                onChange={(e) => {
                  setName(e.target.value)
                  setError(null)
                }}
                placeholder="Full name"
                aria-invalid={Boolean(error)}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="tech-code">Employee Code</FieldLabel>
              <Input
                id="tech-code"
                value={employeeCode}
                onChange={(e) => setEmployeeCode(e.target.value.toUpperCase())}
                placeholder="e.g. TECH-01"
              />
            </Field>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="tech-spec">Specialization</FieldLabel>
              <Select
                value={specialization}
                onValueChange={(v) =>
                  setSpecialization(v as TechnicianSpecialization)
                }
              >
                <SelectTrigger id="tech-spec">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TECHNICIAN_SPECIALIZATIONS.map((sp) => (
                    <SelectItem key={sp} value={sp}>
                      {sp}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field>
              <FieldLabel htmlFor="tech-status">Availability Status</FieldLabel>
              <Select
                value={status}
                onValueChange={(v) => setStatus(v as TechnicianStatus)}
              >
                <SelectTrigger id="tech-status">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TECHNICIAN_STATUSES.map((st) => (
                    <SelectItem key={st} value={st}>
                      {st}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="tech-phone">Phone (Optional)</FieldLabel>
              <Input
                id="tech-phone"
                value={phone}
                onChange={(e) => {
                  setPhone(e.target.value)
                  setError(null)
                }}
                placeholder="+91 98XXXXXXXX"
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="tech-branch">Branch (Optional)</FieldLabel>
              <Input
                id="tech-branch"
                value={branchName}
                onChange={(e) => setBranchName(e.target.value)}
                placeholder="Branch name"
              />
            </Field>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={saving}
              className="bg-[#175441] text-white hover:bg-[#114233]"
            >
              {saving && <Spinner className="mr-1.5 size-4" />}
              {initialTech ? 'Save Technician' : 'Add Technician'}
            </Button>
          </DialogFooter>
        </FieldGroup>
      </form>
    </>
  )
}

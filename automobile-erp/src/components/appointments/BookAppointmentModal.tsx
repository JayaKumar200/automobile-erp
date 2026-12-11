import { useState, type FormEvent } from 'react'
import { AlertCircle, CalendarPlus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { DatePicker } from '@/components/ui/date-picker'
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
import { Spinner } from '@/components/ui/spinner'
import { Textarea } from '@/components/ui/textarea'
import { getTodayIso } from '@/lib/date-utils'
import {
  APPOINTMENT_SERVICE_TYPES,
  APPOINTMENT_TIME_SLOTS,
  type CreateAppointmentValues,
} from '@/types/appointments'
import type { CustomerRecord } from '@/types/crm'

interface BookAppointmentModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  initialLead?: CustomerRecord | null
  availableBranches?: string[]
  bookedBy?: string
  onSubmitAppointment: (values: CreateAppointmentValues) => Promise<void>
}

export function BookAppointmentModal({
  open,
  onOpenChange,
  initialLead = null,
  availableBranches = [],
  bookedBy = '',
  onSubmitAppointment,
}: BookAppointmentModalProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="max-w-lg"
        onOpenAutoFocus={(e) => e.preventDefault()}
      >
        {open && (
          <BookAppointmentBody
            key={initialLead?.id ?? 'new-appointment'}
            initialLead={initialLead}
            availableBranches={availableBranches}
            bookedBy={bookedBy}
            onClose={() => onOpenChange(false)}
            onSubmitAppointment={onSubmitAppointment}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}

function BookAppointmentBody({
  initialLead,
  availableBranches,
  bookedBy,
  onClose,
  onSubmitAppointment,
}: {
  initialLead: CustomerRecord | null
  availableBranches: string[]
  bookedBy: string
  onClose: () => void
  onSubmitAppointment: (values: CreateAppointmentValues) => Promise<void>
}) {
  const todayIso = getTodayIso()
  const [customerName, setCustomerName] = useState(initialLead?.name ?? '')
  const [customerPhone, setCustomerPhone] = useState(initialLead?.mobile ?? '')
  const [customerEmail, setCustomerEmail] = useState(initialLead?.email ?? '')
  const [city, setCity] = useState(initialLead?.city ?? '')
  const [vehicleRegNo, setVehicleRegNo] = useState('')
  const [vehicleModel, setVehicleModel] = useState('')
  const [branchName, setBranchName] = useState(availableBranches[0] ?? '')
  const [appointmentDate, setAppointmentDate] = useState(todayIso)
  const [timeSlot, setTimeSlot] = useState(APPOINTMENT_TIME_SLOTS[1])
  const [serviceType, setServiceType] = useState(APPOINTMENT_SERVICE_TYPES[0])
  const [notes, setNotes] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!customerName.trim() || !customerPhone.trim()) {
      setError('Customer name and mobile number are required.')
      return
    }
    if (!appointmentDate || appointmentDate < todayIso) {
      setError('Select today or a future date for the appointment.')
      return
    }

    setSaving(true)
    setError(null)
    try {
      await onSubmitAppointment({
        customerId: initialLead?.id,
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        customerEmail: customerEmail.trim(),
        city: city.trim(),
        vehicleRegNo: vehicleRegNo.trim().toUpperCase(),
        vehicleModel: vehicleModel.trim(),
        branchName: branchName.trim(),
        appointmentDate,
        timeSlot,
        serviceType,
        notes: notes.trim(),
        bookedBy,
      })
      onClose()
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to book appointment.',
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <DialogHeader>
        <div className="flex items-center gap-2">
          <span className="inline-flex size-8 items-center justify-center rounded-lg bg-[#175441]/10 text-[#175441]">
            <CalendarPlus className="size-4" aria-hidden="true" />
          </span>
          <div>
            <DialogTitle>Book Appointment</DialogTitle>
            <DialogDescription>
              {initialLead
                ? `Schedule a showroom or service appointment for ${initialLead.name}.`
                : 'Schedule a customer or lead appointment.'}
            </DialogDescription>
          </div>
        </div>
      </DialogHeader>

      <form onSubmit={handleSubmit} noValidate>
        <FieldGroup>
          {error && (
            <FieldError className="flex items-center gap-1.5">
              <AlertCircle className="size-4 shrink-0" />
              <span>{error}</span>
            </FieldError>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="apt-name">Customer / Lead Name *</FieldLabel>
              <Input
                id="apt-name"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Full name"
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="apt-phone">Mobile Number *</FieldLabel>
              <Input
                id="apt-phone"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="10-digit mobile"
              />
            </Field>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="apt-date">Appointment Date *</FieldLabel>
              <DatePicker
                id="apt-date"
                value={appointmentDate}
                minDate={todayIso}
                onChange={(iso) => {
                  setAppointmentDate(iso)
                  setError(null)
                }}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="apt-slot">Time Slot *</FieldLabel>
              <Select value={timeSlot} onValueChange={setTimeSlot}>
                <SelectTrigger id="apt-slot">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {APPOINTMENT_TIME_SLOTS.map((slot) => (
                    <SelectItem key={slot} value={slot}>
                      {slot}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="apt-service">Purpose / Service *</FieldLabel>
              <Select value={serviceType} onValueChange={setServiceType}>
                <SelectTrigger id="apt-service">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {APPOINTMENT_SERVICE_TYPES.map((st) => (
                    <SelectItem key={st} value={st}>
                      {st}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field>
              <FieldLabel htmlFor="apt-branch">Branch</FieldLabel>
              <Input
                id="apt-branch"
                list="apt-branch-list"
                value={branchName}
                onChange={(e) => setBranchName(e.target.value)}
                placeholder="Branch name"
              />
              <datalist id="apt-branch-list">
                {availableBranches.map((b) => (
                  <option key={b} value={b} />
                ))}
              </datalist>
            </Field>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Field>
              <FieldLabel htmlFor="apt-reg">Vehicle Reg No</FieldLabel>
              <Input
                id="apt-reg"
                value={vehicleRegNo}
                onChange={(e) => setVehicleRegNo(e.target.value)}
                placeholder="TN-09-AB-1234"
                className="uppercase"
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="apt-model">Vehicle Model</FieldLabel>
              <Input
                id="apt-model"
                value={vehicleModel}
                onChange={(e) => setVehicleModel(e.target.value)}
                placeholder="e.g. Creta SX"
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="apt-city">City</FieldLabel>
              <Input
                id="apt-city"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="City"
              />
            </Field>
          </div>

          <Field>
            <FieldLabel htmlFor="apt-email">Email (Optional)</FieldLabel>
            <Input
              id="apt-email"
              value={customerEmail}
              onChange={(e) => setCustomerEmail(e.target.value)}
              placeholder="name@example.com"
            />
          </Field>

          <Field>
            <FieldLabel htmlFor="apt-notes">Notes</FieldLabel>
            <Textarea
              id="apt-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Any specific customer request or test drive preference"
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
              Confirm Booking
            </Button>
          </DialogFooter>
        </FieldGroup>
      </form>
    </>
  )
}

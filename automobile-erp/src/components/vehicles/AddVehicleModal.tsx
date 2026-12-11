import { useState } from 'react'
import { AlertCircle, CarFront, FileCheck2, ImagePlus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { SelectField } from '@/components/ui/select-field'
import { Spinner } from '@/components/ui/spinner'
import type {
  FuelType,
  InsuranceStatus,
  TransmissionType,
  VehicleFormValues,
} from '@/types/vehicles'

interface AddVehicleModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onAddVehicle: (values: VehicleFormValues) => void | Promise<void>
}

type VehicleErrors = Partial<Record<keyof VehicleFormValues, string>>

const EMPTY_VEHICLE: VehicleFormValues = {
  regNo: '',
  model: '',
  year: '2024',
  fuelType: 'Diesel',
  transmission: 'Automatic',
  engineSpec: '',
  ownerName: '',
  ownerPhone: '',
  ownerEmail: '',
  billingAddress: '',
  billingCity: '',
  billingCountry: '',
  billingPincode: '',
  customerGstin: '',
  vin: '',
  engineNumber: '',
  odometerKm: '',
  insuranceProvider: '',
  insuranceStatus: 'Valid',
  insuranceExpiryLabel: 'Exp Dec 2027',
  rcVerified: true,
  nextServiceKm: '',
  imageUrl: '',
}

function validateVehicleForm(values: VehicleFormValues): VehicleErrors {
  const errors: VehicleErrors = {}
  if (!values.regNo.trim() || values.regNo.trim().length < 6) {
    errors.regNo = 'Enter a valid registration number (e.g. MH-12-TR-4890).'
  }
  if (!values.model.trim() || values.model.trim().length < 2) {
    errors.model = 'Vehicle make & model is required.'
  }
  const yearNum = Number(values.year)
  if (!values.year || Number.isNaN(yearNum) || yearNum < 1995 || yearNum > 2027) {
    errors.year = 'Enter a valid model year (1995–2027).'
  }
  if (!values.ownerName.trim() || values.ownerName.trim().length < 2) {
    errors.ownerName = 'Owner name is required.'
  }
  const phoneDigits = values.ownerPhone.replace(/\D/g, '')
  if (!/^\d{10}$/.test(phoneDigits)) {
    errors.ownerPhone = 'Enter a valid 10-digit owner mobile number.'
  }
  if (
    values.ownerEmail.trim() &&
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.ownerEmail.trim())
  ) {
    errors.ownerEmail = 'Enter a valid owner email address.'
  }
  if (!values.vin.trim() || values.vin.trim().length < 10) {
    errors.vin = 'Enter Chassis / VIN (at least 10 characters).'
  }
  if (!values.engineNumber.trim() || values.engineNumber.trim().length < 6) {
    errors.engineNumber = 'Engine number is required (min 6 characters).'
  }
  const odo = Number(values.odometerKm)
  if (!values.odometerKm || Number.isNaN(odo) || odo < 0) {
    errors.odometerKm = 'Enter current odometer reading in km.'
  }
  if (!values.insuranceProvider.trim()) {
    errors.insuranceProvider = 'Insurance provider is required.'
  }
  const nextSvc = Number(values.nextServiceKm)
  if (!values.nextServiceKm || Number.isNaN(nextSvc) || nextSvc <= odo) {
    errors.nextServiceKm = 'Next service due km must exceed odometer reading.'
  }
  return errors
}

export function AddVehicleModal({
  open,
  onOpenChange,
  onAddVehicle,
}: AddVehicleModalProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl">
        {open && (
          <AddVehicleBody
            onClose={() => onOpenChange(false)}
            onAddVehicle={onAddVehicle}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}

function AddVehicleBody({
  onClose,
  onAddVehicle,
}: {
  onClose: () => void
  onAddVehicle: (values: VehicleFormValues) => void | Promise<void>
}) {
  const [values, setValues] = useState<VehicleFormValues>({ ...EMPTY_VEHICLE })
  const [errors, setErrors] = useState<VehicleErrors>({})
  const [isSaving, setIsSaving] = useState(false)

  const updateField = <K extends keyof VehicleFormValues>(
    field: K,
    next: VehicleFormValues[K],
  ) => {
    setValues((prev) => ({ ...prev, [field]: next }))
    setErrors((prev) => ({ ...prev, [field]: undefined }))
  }

  const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    if (!file.type.startsWith('image/')) {
      setErrors((prev) => ({
        ...prev,
        imageUrl: 'Please select a valid image file (PNG, JPG, WEBP).',
      }))
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      setErrors((prev) => ({
        ...prev,
        imageUrl: 'Image size must be under 5 MB.',
      }))
      return
    }

    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        updateField('imageUrl', reader.result)
      }
    }
    reader.readAsDataURL(file)
  }

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const nextErrors = validateVehicleForm(values)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    setIsSaving(true)
    try {
      await onAddVehicle({
        ...values,
        regNo: values.regNo.trim().toUpperCase(),
        model: values.model.trim(),
        engineSpec: values.engineSpec.trim() || `${values.fuelType} Powertrain`,
        ownerName: values.ownerName.trim(),
        ownerPhone: `+91 ${values.ownerPhone.replace(/\D/g, '')}`,
        vin: values.vin.trim().toUpperCase(),
        engineNumber: values.engineNumber.trim().toUpperCase(),
        insuranceProvider: values.insuranceProvider.trim(),
      })
      onClose()
    } catch (err) {
      setErrors({
        regNo:
          err instanceof Error ? err.message : 'Failed to register vehicle.',
      })
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <>
      <DialogHeader>
        <div className="flex items-center gap-2">
          <span className="inline-flex size-8 items-center justify-center rounded-lg bg-[#175441]/10 text-[#175441]">
            <CarFront className="size-4" aria-hidden="true" />
          </span>
          <div>
            <DialogTitle>Register New Vehicle</DialogTitle>
            <DialogDescription>
              Add vehicle registration, VIN/chassis, engine number, RC
              verification, and insurance details.
            </DialogDescription>
          </div>
        </div>
      </DialogHeader>

      <form onSubmit={(e) => void handleSubmit(e)} noValidate className="space-y-4">
        {/* Vehicle Image Upload */}
        <div className="space-y-2">
          <Label htmlFor="veh-image">Upload Vehicle Image</Label>
          {values.imageUrl ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-muted/25 p-3">
              <div className="flex items-center gap-3">
                <img
                  src={values.imageUrl}
                  alt="Uploaded vehicle preview"
                  className="h-16 w-24 rounded-md border border-border object-cover"
                />
                <div>
                  <p className="text-xs font-semibold text-foreground">
                    Vehicle photo attached
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    Ready to display in Vehicle Registry
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <label
                  htmlFor="veh-image"
                  className="inline-flex h-8 cursor-pointer items-center rounded-md border border-input bg-card px-2.5 text-xs font-medium text-foreground hover:bg-accent"
                >
                  Change
                </label>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => updateField('imageUrl', '')}
                  className="h-8 px-2 text-xs text-destructive hover:text-destructive"
                >
                  <Trash2 className="size-3.5" />
                  Remove
                </Button>
              </div>
            </div>
          ) : (
            <label
              htmlFor="veh-image"
              className="flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-lg border border-dashed border-input bg-muted/20 px-4 py-4 text-center transition-colors hover:border-[#175441] hover:bg-[#175441]/5"
            >
              <ImagePlus className="size-5 text-[#175441]" aria-hidden="true" />
              <span className="text-xs font-semibold text-foreground">
                Click to upload vehicle image
              </span>
              <span className="text-[11px] text-muted-foreground">
                PNG, JPG or WEBP up to 5 MB
              </span>
            </label>
          )}
          <input
            id="veh-image"
            type="file"
            accept="image/*"
            onChange={handleImageUpload}
            disabled={isSaving}
            className="sr-only"
          />
          {errors.imageUrl && <FieldError message={errors.imageUrl} />}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="space-y-1.5">
            <Label htmlFor="veh-reg">
              Registration No <span className="text-destructive">*</span>
            </Label>
            <Input
              id="veh-reg"
              placeholder="MH-12-TR-4890"
              value={values.regNo}
              onChange={(e) => updateField('regNo', e.target.value.toUpperCase())}
              aria-invalid={Boolean(errors.regNo)}
              disabled={isSaving}
            />
            {errors.regNo && <FieldError message={errors.regNo} />}
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="veh-model">
              Make &amp; Model <span className="text-destructive">*</span>
            </Label>
            <Input
              id="veh-model"
              placeholder="e.g. Hyundai Creta SX (O)"
              value={values.model}
              onChange={(e) => updateField('model', e.target.value)}
              aria-invalid={Boolean(errors.model)}
              disabled={isSaving}
            />
            {errors.model && <FieldError message={errors.model} />}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="veh-year">Model Year</Label>
            <Input
              id="veh-year"
              inputMode="numeric"
              maxLength={4}
              value={values.year}
              onChange={(e) =>
                updateField('year', e.target.value.replace(/\D/g, ''))
              }
              aria-invalid={Boolean(errors.year)}
              disabled={isSaving}
            />
            {errors.year && <FieldError message={errors.year} />}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="veh-fuel">Fuel Type</Label>
            <SelectField
              id="veh-fuel"
              value={values.fuelType}
              onChange={(e) => updateField('fuelType', e.target.value as FuelType)}
              disabled={isSaving}
            >
              <option value="Diesel">Diesel</option>
              <option value="Petrol">Petrol</option>
              <option value="EV / Hybrid">EV / Hybrid</option>
              <option value="CNG">CNG</option>
            </SelectField>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="veh-trans">Transmission</Label>
            <SelectField
              id="veh-trans"
              value={values.transmission}
              onChange={(e) =>
                updateField('transmission', e.target.value as TransmissionType)
              }
              disabled={isSaving}
            >
              <option value="Automatic">Automatic</option>
              <option value="Manual">Manual</option>
            </SelectField>
          </div>
        </div>

        {/* Technical & Identification */}
        <div className="grid grid-cols-1 gap-4 rounded-lg border border-border/80 bg-muted/25 p-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="veh-vin">
              Chassis / VIN Number <span className="text-destructive">*</span>
            </Label>
            <Input
              id="veh-vin"
              placeholder="MALC381RLPM482910"
              value={values.vin}
              onChange={(e) => updateField('vin', e.target.value.toUpperCase())}
              aria-invalid={Boolean(errors.vin)}
              disabled={isSaving}
              className="font-mono text-xs"
            />
            {errors.vin && <FieldError message={errors.vin} />}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="veh-eng">
              Engine Number <span className="text-destructive">*</span>
            </Label>
            <Input
              id="veh-eng"
              placeholder="D4FAPU291044"
              value={values.engineNumber}
              onChange={(e) =>
                updateField('engineNumber', e.target.value.toUpperCase())
              }
              aria-invalid={Boolean(errors.engineNumber)}
              disabled={isSaving}
              className="font-mono text-xs"
            />
            {errors.engineNumber && <FieldError message={errors.engineNumber} />}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="veh-odo">
              Odometer Reading (km) <span className="text-destructive">*</span>
            </Label>
            <Input
              id="veh-odo"
              inputMode="numeric"
              placeholder="42180"
              value={values.odometerKm}
              onChange={(e) =>
                updateField('odometerKm', e.target.value.replace(/\D/g, ''))
              }
              aria-invalid={Boolean(errors.odometerKm)}
              disabled={isSaving}
            />
            {errors.odometerKm && <FieldError message={errors.odometerKm} />}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="veh-next-svc">
              Next Service Due (km) <span className="text-destructive">*</span>
            </Label>
            <Input
              id="veh-next-svc"
              inputMode="numeric"
              placeholder="50000"
              value={values.nextServiceKm}
              onChange={(e) =>
                updateField('nextServiceKm', e.target.value.replace(/\D/g, ''))
              }
              aria-invalid={Boolean(errors.nextServiceKm)}
              disabled={isSaving}
            />
            {errors.nextServiceKm && <FieldError message={errors.nextServiceKm} />}
          </div>
        </div>

        {/* Owner, Insurance & RC */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="veh-owner">
              Owner Name <span className="text-destructive">*</span>
            </Label>
            <Input
              id="veh-owner"
              placeholder="Rohan Kulkarni"
              value={values.ownerName}
              onChange={(e) => updateField('ownerName', e.target.value)}
              aria-invalid={Boolean(errors.ownerName)}
              disabled={isSaving}
            />
            {errors.ownerName && <FieldError message={errors.ownerName} />}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="veh-phone">
              Owner Mobile <span className="text-destructive">*</span>
            </Label>
            <Input
              id="veh-phone"
              inputMode="numeric"
              maxLength={10}
              placeholder="10-digit mobile"
              value={values.ownerPhone}
              onChange={(e) =>
                updateField('ownerPhone', e.target.value.replace(/\D/g, ''))
              }
              aria-invalid={Boolean(errors.ownerPhone)}
              disabled={isSaving}
            />
            {errors.ownerPhone && <FieldError message={errors.ownerPhone} />}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="veh-owner-email">Owner Email</Label>
            <Input
              id="veh-owner-email"
              type="email"
              placeholder="owner@example.com"
              value={values.ownerEmail}
              onChange={(e) => updateField('ownerEmail', e.target.value)}
              aria-invalid={Boolean(errors.ownerEmail)}
              disabled={isSaving}
            />
            {errors.ownerEmail && <FieldError message={errors.ownerEmail} />}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="veh-ins-provider">
              Insurance Provider <span className="text-destructive">*</span>
            </Label>
            <Input
              id="veh-ins-provider"
              placeholder="HDFC Ergo / ICICI Lombard"
              value={values.insuranceProvider}
              onChange={(e) => updateField('insuranceProvider', e.target.value)}
              aria-invalid={Boolean(errors.insuranceProvider)}
              disabled={isSaving}
            />
            {errors.insuranceProvider && (
              <FieldError message={errors.insuranceProvider} />
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="veh-ins-status">Insurance Status</Label>
              <SelectField
                id="veh-ins-status"
                value={values.insuranceStatus}
                onChange={(e) =>
                  updateField('insuranceStatus', e.target.value as InsuranceStatus)
                }
                disabled={isSaving}
              >
                <option value="Valid">Valid</option>
                <option value="Expiring in 30d">Expiring in 30d</option>
                <option value="Expired">Expired</option>
              </SelectField>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="veh-ins-exp">Expiry Date</Label>
              <Input
                id="veh-ins-exp"
                placeholder="Exp 14 Aug 2027"
                value={values.insuranceExpiryLabel}
                onChange={(e) =>
                  updateField('insuranceExpiryLabel', e.target.value)
                }
                disabled={isSaving}
              />
            </div>
          </div>
        </div>

        <section className="space-y-3 rounded-lg border border-border/80 bg-muted/25 p-4">
          <div>
            <h3 className="text-sm font-semibold text-foreground">
              Billing Address
            </h3>
            <p className="text-xs text-muted-foreground">
              Optional owner billing details for invoices and records.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="veh-billing-address">Address</Label>
              <Input
                id="veh-billing-address"
                placeholder="Street address"
                value={values.billingAddress}
                onChange={(e) => updateField('billingAddress', e.target.value)}
                disabled={isSaving}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="veh-billing-city">City</Label>
              <Input
                id="veh-billing-city"
                placeholder="City"
                value={values.billingCity}
                onChange={(e) => updateField('billingCity', e.target.value)}
                disabled={isSaving}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="veh-billing-country">Country</Label>
              <Input
                id="veh-billing-country"
                placeholder="Country"
                value={values.billingCountry}
                onChange={(e) => updateField('billingCountry', e.target.value)}
                disabled={isSaving}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="veh-billing-pincode">Postal Code</Label>
              <Input
                id="veh-billing-pincode"
                placeholder="Postal code"
                value={values.billingPincode}
                onChange={(e) => updateField('billingPincode', e.target.value)}
                disabled={isSaving}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="veh-customer-gstin">GSTIN</Label>
              <Input
                id="veh-customer-gstin"
                placeholder="GST registration number"
                value={values.customerGstin}
                onChange={(e) =>
                  updateField('customerGstin', e.target.value.toUpperCase())
                }
                disabled={isSaving}
                className="uppercase"
              />
            </div>
          </div>
        </section>

        <label className="flex cursor-pointer items-center justify-between rounded-lg border border-border bg-card px-4 py-3">
          <div className="flex items-center gap-2.5">
            <FileCheck2 className="size-4 text-[#175441]" aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold text-foreground">
                RC Document Verification
              </p>
              <p className="text-xs text-muted-foreground">
                Mark Registration Certificate as physically / Vahan verified
              </p>
            </div>
          </div>
          <input
            type="checkbox"
            checked={values.rcVerified}
            onChange={(e) => updateField('rcVerified', e.target.checked)}
            className="size-4 accent-[#175441]"
          />
        </label>

        <DialogFooter>
          <Button type="button" variant="outline" disabled={isSaving} onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={isSaving}
            className="bg-[#175441] text-white hover:bg-[#114233]"
          >
            {isSaving ? (
              <>
                <Spinner />
                <span>Adding Vehicle...</span>
              </>
            ) : (
              'Add Vehicle'
            )}
          </Button>
        </DialogFooter>
      </form>
    </>
  )
}

function FieldError({ message }: { message: string }) {
  return (
    <p
      role="alert"
      className="flex items-center gap-1.5 text-xs font-medium text-destructive"
    >
      <AlertCircle className="size-3.5 shrink-0" aria-hidden="true" />
      <span>{message}</span>
    </p>
  )
}

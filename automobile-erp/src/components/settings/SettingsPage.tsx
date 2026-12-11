import { useState } from 'react'
import {
  AlertCircle,
  Building2,
  CarFront,
  CheckCircle2,
  ImagePlus,
  Landmark,
  RotateCcw,
  Trash2,
  UserCircle2,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { SelectField } from '@/components/ui/select-field'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import { Spinner } from '@/components/ui/spinner'
import { WorkshopSetupSection } from '@/components/settings/WorkshopSetupSection'
import type { BankAccountType, OfficeSettings } from '@/types/settings'
import type {
  WorkshopBayFormValues,
  WorkshopBayItem,
  WorkshopTechnicianFormValues,
  WorkshopTechnicianItem,
} from '@/types/workshop'

interface SettingsPageProps {
  settings: OfficeSettings
  operatorName: string
  onSaveSettings: (next: OfficeSettings) => void | Promise<void>
  workshopBays: WorkshopBayItem[]
  workshopTechnicians: WorkshopTechnicianItem[]
  availableBranches: string[]
  workshopLoading: boolean
  workshopError: string | null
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

type SettingsErrors = Partial<Record<keyof OfficeSettings, string>>

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const IFSC_REGEX = /^[A-Z]{4}0[A-Z0-9]{6}$/
const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/

function validateSettings(values: OfficeSettings): SettingsErrors {
  const errors: SettingsErrors = {}

  if (!values.organizationName.trim() || values.organizationName.trim().length < 2) {
    errors.organizationName = 'Organization name is required.'
  }
  if (!values.officeName.trim()) {
    errors.officeName = 'Office / branch name is required.'
  }
  if (values.gstin.trim() && !GSTIN_REGEX.test(values.gstin.trim().toUpperCase())) {
    errors.gstin = 'Enter a valid 15-character GSTIN.'
  }
  if (!/^\d{10}$/.test(values.phone.replace(/\D/g, ''))) {
    errors.phone = 'Enter a valid 10-digit office phone number.'
  }
  if (!EMAIL_REGEX.test(values.email.trim())) {
    errors.email = 'Enter a valid office email address.'
  }
  if (!values.address.trim() || values.address.trim().length < 5) {
    errors.address = 'Street address is required (min 5 characters).'
  }
  if (!values.city.trim()) {
    errors.city = 'City is required.'
  }
  if (!values.state.trim()) {
    errors.state = 'State is required.'
  }
  if (!values.country.trim()) {
    errors.country = 'Country is required.'
  }
  if (!/^\d{6}$/.test(values.pincode.replace(/\D/g, ''))) {
    errors.pincode = 'Enter a valid 6-digit pincode.'
  }
  if (!values.bankName.trim()) {
    errors.bankName = 'Bank name is required.'
  }
  if (!values.accountHolderName.trim()) {
    errors.accountHolderName = 'Account holder name is required.'
  }
  const accDigits = values.accountNumber.replace(/\D/g, '')
  if (accDigits.length < 9 || accDigits.length > 18) {
    errors.accountNumber = 'Account number must be 9 to 18 digits.'
  }
  if (!IFSC_REGEX.test(values.ifscCode.trim().toUpperCase())) {
    errors.ifscCode = 'Enter a valid 11-character IFSC code (e.g. HDFC0001428).'
  }
  if (!values.bankBranch.trim()) {
    errors.bankBranch = 'Bank branch name is required.'
  }

  return errors
}

export function SettingsPage({
  settings,
  operatorName,
  onSaveSettings,
  workshopBays,
  workshopTechnicians,
  availableBranches,
  workshopLoading,
  workshopError,
  onSaveBay,
  onDeleteBay,
  onSaveTechnician,
  onDeleteTechnician,
}: SettingsPageProps) {
  const [values, setValues] = useState<OfficeSettings>(() => ({ ...settings }))
  const [errors, setErrors] = useState<SettingsErrors>({})
  const [isSaving, setIsSaving] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [removeAssetTarget, setRemoveAssetTarget] = useState<
    'logoUrl' | 'profileImageUrl' | null
  >(null)

  const updateField = <K extends keyof OfficeSettings>(
    field: K,
    next: OfficeSettings[K],
  ) => {
    setValues((prev) => ({ ...prev, [field]: next }))
    setErrors((prev) => ({ ...prev, [field]: undefined }))
  }

  const handleImageFile = (
    field: 'logoUrl' | 'profileImageUrl',
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0]
    if (!file) return

    if (!file.type.startsWith('image/')) {
      setErrors((prev) => ({
        ...prev,
        [field]: 'Select a valid PNG, JPG, SVG, or WEBP image.',
      }))
      return
    }
    if (file.size > 4 * 1024 * 1024) {
      setErrors((prev) => ({
        ...prev,
        [field]: 'Image size must be under 4 MB.',
      }))
      return
    }

    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        updateField(field, reader.result)
      }
    }
    reader.readAsDataURL(file)
  }

  const handleResetChanges = () => {
    setValues({ ...settings })
    setErrors({})
    setToast(null)
  }

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSaveError(null)
    const nextErrors = validateSettings(values)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) {
      return
    }

    setIsSaving(true)
    const sanitized: OfficeSettings = {
      ...values,
      organizationName: values.organizationName.trim(),
      tagline: values.tagline.trim() || 'Automobile ERP',
      officeName: values.officeName.trim(),
      gstin: values.gstin.trim().toUpperCase(),
      phone: values.phone.replace(/\D/g, ''),
      email: values.email.trim(),
      address: values.address.trim(),
      city: values.city.trim(),
      state: values.state.trim(),
      country: values.country.trim(),
      pincode: values.pincode.replace(/\D/g, ''),
      bankName: values.bankName.trim(),
      accountHolderName: values.accountHolderName.trim(),
      accountNumber: values.accountNumber.replace(/\D/g, ''),
      ifscCode: values.ifscCode.trim().toUpperCase(),
      bankBranch: values.bankBranch.trim(),
      upiId: values.upiId.trim(),
    }

    try {
      await onSaveSettings(sanitized)
      setValues(sanitized)
      setToast('Office branding, address, and bank settings saved to database.')
    } catch (err) {
      setSaveError(
        err instanceof Error ? err.message : 'Failed to save office settings.',
      )
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div className="flex flex-col gap-6">
    <form onSubmit={(e) => void handleSubmit(e)} noValidate className="flex flex-col gap-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-foreground">
            Settings
          </h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Configure organization branding, office address, and bank details.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={isSaving}
            onClick={handleResetChanges}
            className="gap-1.5"
          >
            <RotateCcw className="size-4" aria-hidden="true" />
            Reset
          </Button>
          <Button
            type="submit"
            disabled={isSaving}
            className="bg-[#175441] font-medium text-white hover:bg-[#114233]"
          >
            {isSaving ? (
              <>
                <Spinner />
                <span>Saving...</span>
              </>
            ) : (
              'Save Settings'
            )}
          </Button>
        </div>
      </div>

      {saveError && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-800"
        >
          <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
          <span>{saveError}</span>
        </div>
      )}

      {toast && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-900"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="size-4 text-emerald-700" aria-hidden="true" />
            <span>{toast}</span>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setToast(null)}
            className="h-7 px-2 text-xs text-emerald-800"
          >
            Dismiss
          </Button>
        </div>
      )}

      {/* 1. Branding, Logo & Profile Image */}
      <Card className="border-border/80">
        <CardHeader className="pb-4">
          <div className="flex items-center gap-2">
            <span className="inline-flex size-8 items-center justify-center rounded-lg bg-[#175441]/10 text-[#175441]">
              <UserCircle2 className="size-4" aria-hidden="true" />
            </span>
            <div>
              <CardTitle className="text-base font-semibold text-foreground">
                Branding &amp; Profile Media
              </CardTitle>
              <CardDescription className="text-xs">
                Update organization name, sidebar logo, and operator profile photo.
              </CardDescription>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="set-org-name">
                Organization Name <span className="text-destructive">*</span>
              </Label>
              <Input
                id="set-org-name"
                value={values.organizationName}
                onChange={(e) => updateField('organizationName', e.target.value)}
                aria-invalid={Boolean(errors.organizationName)}
                disabled={isSaving}
              />
              {errors.organizationName && (
                <FieldError message={errors.organizationName} />
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="set-tagline">Subtitle / Tagline</Label>
              <Input
                id="set-tagline"
                placeholder="Automobile ERP"
                value={values.tagline}
                onChange={(e) => updateField('tagline', e.target.value)}
                disabled={isSaving}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {/* Company Logo */}
            <div className="rounded-lg border border-border/80 bg-muted/20 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-medium text-foreground">
                    Organization Logo
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Shown in sidebar header and invoices
                  </p>
                </div>
                {values.logoUrl && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setRemoveAssetTarget('logoUrl')}
                    className="h-8 gap-1 px-2 text-xs text-destructive hover:text-destructive"
                  >
                    <Trash2 className="size-3.5" />
                    Remove Logo
                  </Button>
                )}
              </div>

              <div className="flex items-center gap-4">
                <div className="flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border bg-[#175441] text-white">
                  {values.logoUrl ? (
                    <img
                      src={values.logoUrl}
                      alt="Organization logo preview"
                      className="size-full object-cover"
                    />
                  ) : (
                    <CarFront className="size-6" aria-hidden="true" />
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <label
                    htmlFor="set-logo-upload"
                    className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-md border border-input bg-card px-3 text-xs font-medium text-foreground shadow-xs hover:bg-accent"
                  >
                    <ImagePlus className="size-3.5 text-[#175441]" />
                    {values.logoUrl ? 'Change Logo' : 'Upload Logo'}
                  </label>
                  <input
                    id="set-logo-upload"
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleImageFile('logoUrl', e)}
                    disabled={isSaving}
                    className="sr-only"
                  />
                </div>
              </div>
              {errors.logoUrl && <FieldError message={errors.logoUrl} />}
            </div>

            {/* Profile Image */}
            <div className="rounded-lg border border-border/80 bg-muted/20 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-medium text-foreground">
                    Profile Image
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Displayed in top bar and sidebar profile
                  </p>
                </div>
                {values.profileImageUrl && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setRemoveAssetTarget('profileImageUrl')}
                    className="h-8 gap-1 px-2 text-xs text-destructive hover:text-destructive"
                  >
                    <Trash2 className="size-3.5" />
                    Remove Photo
                  </Button>
                )}
              </div>

              <div className="flex items-center gap-4">
                <div className="flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-full border border-border bg-[#175441] text-sm font-semibold text-white">
                  {values.profileImageUrl ? (
                    <img
                      src={values.profileImageUrl}
                      alt="Operator profile preview"
                      className="size-full object-cover"
                    />
                  ) : (
                    operatorName.slice(0, 2).toUpperCase()
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <label
                    htmlFor="set-profile-upload"
                    className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-md border border-input bg-card px-3 text-xs font-medium text-foreground shadow-xs hover:bg-accent"
                  >
                    <ImagePlus className="size-3.5 text-[#175441]" />
                    {values.profileImageUrl ? 'Change Photo' : 'Upload Photo'}
                  </label>
                  <input
                    id="set-profile-upload"
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleImageFile('profileImageUrl', e)}
                    disabled={isSaving}
                    className="sr-only"
                  />
                </div>
              </div>
              {errors.profileImageUrl && (
                <FieldError message={errors.profileImageUrl} />
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 2. Office Details */}
      <Card className="border-border/80">
        <CardHeader className="pb-4">
          <div className="flex items-center gap-2">
            <span className="inline-flex size-8 items-center justify-center rounded-lg bg-[#175441]/10 text-[#175441]">
              <Building2 className="size-4" aria-hidden="true" />
            </span>
            <div>
              <CardTitle className="text-base font-semibold text-foreground">
                Office Details
              </CardTitle>
              <CardDescription className="text-xs">
                Registered dealership / workshop address, GSTIN, and contact details.
              </CardDescription>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="set-office-name">
                Office / Center Name <span className="text-destructive">*</span>
              </Label>
              <Input
                id="set-office-name"
                value={values.officeName}
                onChange={(e) => updateField('officeName', e.target.value)}
                aria-invalid={Boolean(errors.officeName)}
                disabled={isSaving}
              />
              {errors.officeName && <FieldError message={errors.officeName} />}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="set-gstin">GSTIN</Label>
              <Input
                id="set-gstin"
                maxLength={15}
                placeholder="27AABCA9182F1Z5"
                value={values.gstin}
                onChange={(e) =>
                  updateField('gstin', e.target.value.toUpperCase())
                }
                aria-invalid={Boolean(errors.gstin)}
                disabled={isSaving}
                className="font-mono text-sm"
              />
              {errors.gstin && <FieldError message={errors.gstin} />}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="set-phone">
                Office Phone <span className="text-destructive">*</span>
              </Label>
              <Input
                id="set-phone"
                inputMode="numeric"
                maxLength={10}
                value={values.phone}
                onChange={(e) =>
                  updateField('phone', e.target.value.replace(/\D/g, ''))
                }
                aria-invalid={Boolean(errors.phone)}
                disabled={isSaving}
              />
              {errors.phone && <FieldError message={errors.phone} />}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="set-email">
                Office Email <span className="text-destructive">*</span>
              </Label>
              <Input
                id="set-email"
                type="email"
                value={values.email}
                onChange={(e) => updateField('email', e.target.value)}
                aria-invalid={Boolean(errors.email)}
                disabled={isSaving}
              />
              {errors.email && <FieldError message={errors.email} />}
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="set-address">
                Street Address <span className="text-destructive">*</span>
              </Label>
              <Input
                id="set-address"
                value={values.address}
                onChange={(e) => updateField('address', e.target.value)}
                aria-invalid={Boolean(errors.address)}
                disabled={isSaving}
              />
              {errors.address && <FieldError message={errors.address} />}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-1.5">
              <Label htmlFor="set-city">
                City <span className="text-destructive">*</span>
              </Label>
              <Input
                id="set-city"
                value={values.city}
                onChange={(e) => updateField('city', e.target.value)}
                aria-invalid={Boolean(errors.city)}
                disabled={isSaving}
              />
              {errors.city && <FieldError message={errors.city} />}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="set-state">
                State <span className="text-destructive">*</span>
              </Label>
              <Input
                id="set-state"
                value={values.state}
                onChange={(e) => updateField('state', e.target.value)}
                aria-invalid={Boolean(errors.state)}
                disabled={isSaving}
              />
              {errors.state && <FieldError message={errors.state} />}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="set-country">
                Country <span className="text-destructive">*</span>
              </Label>
              <Input
                id="set-country"
                value={values.country}
                onChange={(e) => updateField('country', e.target.value)}
                aria-invalid={Boolean(errors.country)}
                disabled={isSaving}
              />
              {errors.country && <FieldError message={errors.country} />}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="set-pincode">
                Pincode <span className="text-destructive">*</span>
              </Label>
              <Input
                id="set-pincode"
                inputMode="numeric"
                maxLength={6}
                value={values.pincode}
                onChange={(e) =>
                  updateField('pincode', e.target.value.replace(/\D/g, ''))
                }
                aria-invalid={Boolean(errors.pincode)}
                disabled={isSaving}
              />
              {errors.pincode && <FieldError message={errors.pincode} />}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 3. Bank Details */}
      <Card className="border-border/80">
        <CardHeader className="pb-4">
          <div className="flex items-center gap-2">
            <span className="inline-flex size-8 items-center justify-center rounded-lg bg-[#175441]/10 text-[#175441]">
              <Landmark className="size-4" aria-hidden="true" />
            </span>
            <div>
              <CardTitle className="text-base font-semibold text-foreground">
                Bank Details
              </CardTitle>
              <CardDescription className="text-xs">
                Bank account information displayed on GST invoices and receipts.
              </CardDescription>
            </div>
          </div>
        </CardHeader>

        <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="space-y-1.5">
            <Label htmlFor="set-bank-name">
              Bank Name <span className="text-destructive">*</span>
            </Label>
            <Input
              id="set-bank-name"
              placeholder="e.g. HDFC Bank"
              value={values.bankName}
              onChange={(e) => updateField('bankName', e.target.value)}
              aria-invalid={Boolean(errors.bankName)}
              disabled={isSaving}
            />
            {errors.bankName && <FieldError message={errors.bankName} />}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="set-acc-holder">
              Account Holder Name <span className="text-destructive">*</span>
            </Label>
            <Input
              id="set-acc-holder"
              value={values.accountHolderName}
              onChange={(e) => updateField('accountHolderName', e.target.value)}
              aria-invalid={Boolean(errors.accountHolderName)}
              disabled={isSaving}
            />
            {errors.accountHolderName && (
              <FieldError message={errors.accountHolderName} />
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="set-acc-num">
              Account Number <span className="text-destructive">*</span>
            </Label>
            <Input
              id="set-acc-num"
              inputMode="numeric"
              maxLength={18}
              value={values.accountNumber}
              onChange={(e) =>
                updateField('accountNumber', e.target.value.replace(/\D/g, ''))
              }
              aria-invalid={Boolean(errors.accountNumber)}
              disabled={isSaving}
              className="font-mono text-sm"
            />
            {errors.accountNumber && (
              <FieldError message={errors.accountNumber} />
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="set-ifsc">
              IFSC Code <span className="text-destructive">*</span>
            </Label>
            <Input
              id="set-ifsc"
              maxLength={11}
              placeholder="HDFC0001428"
              value={values.ifscCode}
              onChange={(e) =>
                updateField('ifscCode', e.target.value.toUpperCase())
              }
              aria-invalid={Boolean(errors.ifscCode)}
              disabled={isSaving}
              className="font-mono text-sm"
            />
            {errors.ifscCode && <FieldError message={errors.ifscCode} />}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="set-bank-branch">
              Bank Branch <span className="text-destructive">*</span>
            </Label>
            <Input
              id="set-bank-branch"
              value={values.bankBranch}
              onChange={(e) => updateField('bankBranch', e.target.value)}
              aria-invalid={Boolean(errors.bankBranch)}
              disabled={isSaving}
            />
            {errors.bankBranch && <FieldError message={errors.bankBranch} />}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="set-acc-type">Account Type</Label>
            <SelectField
              id="set-acc-type"
              value={values.accountType}
              onChange={(e) =>
                updateField('accountType', e.target.value as BankAccountType)
              }
              disabled={isSaving}
            >
              <option value="Current">Current Account</option>
              <option value="Savings">Savings Account</option>
              <option value="Overdraft">Overdraft Account</option>
            </SelectField>
          </div>

          <div className="space-y-1.5 sm:col-span-2 lg:col-span-3">
            <Label htmlFor="set-upi">UPI ID (Optional)</Label>
            <Input
              id="set-upi"
              placeholder="autopulse@hdfcbank"
              value={values.upiId}
              onChange={(e) => updateField('upiId', e.target.value)}
              disabled={isSaving}
              className="max-w-md"
            />
          </div>
        </CardContent>
      </Card>
    </form>

      <WorkshopSetupSection
        bays={workshopBays}
        technicians={workshopTechnicians}
        availableBranches={availableBranches}
        isLoading={workshopLoading}
        loadError={workshopError}
        onSaveBay={onSaveBay}
        onDeleteBay={onDeleteBay}
        onSaveTechnician={onSaveTechnician}
        onDeleteTechnician={onDeleteTechnician}
      />

      <ConfirmDialog
        open={Boolean(removeAssetTarget)}
        onOpenChange={(open) => {
          if (!open) setRemoveAssetTarget(null)
        }}
        title={
          removeAssetTarget === 'logoUrl'
            ? 'Remove Organization Logo?'
            : 'Remove Profile Photo?'
        }
        description={
          removeAssetTarget === 'logoUrl'
            ? 'This will remove the uploaded logo from the sidebar header and invoice PDFs once settings are saved.'
            : 'This will remove your uploaded profile image from the top bar and sidebar once settings are saved.'
        }
        confirmLabel="Remove"
        variant="destructive"
        icon="delete"
        onConfirm={() => {
          if (!removeAssetTarget) return
          updateField(removeAssetTarget, null)
        }}
      />
    </div>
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

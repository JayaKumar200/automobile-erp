import { useState } from 'react'
import { AlertCircle, PackagePlus } from 'lucide-react'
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
import type { SparePartCategory, SparePartFormValues } from '@/types/spare-parts'

interface AddSparePartModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onAddPart: (values: SparePartFormValues) => void | Promise<void>
}

type PartErrors = Partial<Record<keyof SparePartFormValues, string>>

const EMPTY_PART: SparePartFormValues = {
  name: '',
  sku: '',
  barcode: '',
  category: 'Engine Service',
  brand: '',
  binLocation: '',
  availableCount: '',
  minCount: '10',
  maxCount: '50',
  purchasingPrice: '',
  sellingPrice: '',
}

function validatePartForm(values: SparePartFormValues): PartErrors {
  const errors: PartErrors = {}
  if (!values.name.trim() || values.name.trim().length < 2) {
    errors.name = 'Spare part name is required.'
  }
  if (!values.sku.trim()) {
    errors.sku = 'SKU code is required.'
  }
  if (!/^\d{8,14}$/.test(values.barcode.trim())) {
    errors.barcode = 'Barcode must be 8 to 14 digits.'
  }
  if (!values.brand.trim()) {
    errors.brand = 'Brand is required.'
  }
  const avail = Number(values.availableCount)
  const min = Number(values.minCount)
  const max = Number(values.maxCount)
  if (values.availableCount === '' || Number.isNaN(avail) || avail < 0) {
    errors.availableCount = 'Enter valid available quantity (0 or more).'
  }
  if (values.minCount === '' || Number.isNaN(min) || min < 0) {
    errors.minCount = 'Enter valid min count.'
  }
  if (values.maxCount === '' || Number.isNaN(max) || max <= min) {
    errors.maxCount = 'Max count must be greater than min count.'
  }
  const buy = Number(values.purchasingPrice)
  const sell = Number(values.sellingPrice)
  if (!values.purchasingPrice || Number.isNaN(buy) || buy <= 0) {
    errors.purchasingPrice = 'Enter valid purchasing price.'
  }
  if (!values.sellingPrice || Number.isNaN(sell) || sell < buy) {
    errors.sellingPrice = 'Selling price must be >= purchasing price.'
  }
  return errors
}

export function AddSparePartModal({
  open,
  onOpenChange,
  onAddPart,
}: AddSparePartModalProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        {open && (
          <AddSparePartBody
            onClose={() => onOpenChange(false)}
            onAddPart={onAddPart}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}

function AddSparePartBody({
  onClose,
  onAddPart,
}: {
  onClose: () => void
  onAddPart: (values: SparePartFormValues) => void | Promise<void>
}) {
  const [values, setValues] = useState<SparePartFormValues>({ ...EMPTY_PART })
  const [errors, setErrors] = useState<PartErrors>({})
  const [isSaving, setIsSaving] = useState(false)

  const updateField = <K extends keyof SparePartFormValues>(
    field: K,
    next: SparePartFormValues[K],
  ) => {
    setValues((prev) => ({ ...prev, [field]: next }))
    setErrors((prev) => ({ ...prev, [field]: undefined }))
  }

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const nextErrors = validatePartForm(values)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    setIsSaving(true)
    try {
      await onAddPart({
        ...values,
        name: values.name.trim(),
        sku: values.sku.trim().toUpperCase(),
        barcode: values.barcode.trim(),
        brand: values.brand.trim(),
        binLocation: values.binLocation.trim() || 'Main Store · Rack A',
      })
      onClose()
    } catch (err) {
      setErrors({
        name:
          err instanceof Error ? err.message : 'Failed to save spare part.',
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
            <PackagePlus className="size-4" aria-hidden="true" />
          </span>
          <div>
            <DialogTitle>Add New Spare Part</DialogTitle>
            <DialogDescription>
              Register spare part details, barcode number, min/max thresholds, and
              purchasing/selling pricing.
            </DialogDescription>
          </div>
        </div>
      </DialogHeader>

      <form onSubmit={(e) => void handleSubmit(e)} noValidate className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="prt-name">
              Spare Part Name <span className="text-destructive">*</span>
            </Label>
            <Input
              id="prt-name"
              placeholder="e.g. Bosch Oil Filter OF-204"
              value={values.name}
              onChange={(e) => updateField('name', e.target.value)}
              aria-invalid={Boolean(errors.name)}
              disabled={isSaving}
            />
            {errors.name && <FieldError message={errors.name} />}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="prt-barcode">
              Barcode Number <span className="text-destructive">*</span>
            </Label>
            <Input
              id="prt-barcode"
              inputMode="numeric"
              maxLength={14}
              placeholder="8904123001042"
              value={values.barcode}
              onChange={(e) =>
                updateField('barcode', e.target.value.replace(/\D/g, ''))
              }
              aria-invalid={Boolean(errors.barcode)}
              disabled={isSaving}
              className="font-mono text-xs"
            />
            {errors.barcode && <FieldError message={errors.barcode} />}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="prt-sku">
              SKU Code <span className="text-destructive">*</span>
            </Label>
            <Input
              id="prt-sku"
              placeholder="OEM-OF-204"
              value={values.sku}
              onChange={(e) => updateField('sku', e.target.value.toUpperCase())}
              aria-invalid={Boolean(errors.sku)}
              disabled={isSaving}
              className="font-mono text-xs"
            />
            {errors.sku && <FieldError message={errors.sku} />}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="prt-cat">Category</Label>
            <SelectField
              id="prt-cat"
              value={values.category}
              onChange={(e) =>
                updateField('category', e.target.value as SparePartCategory)
              }
              disabled={isSaving}
            >
              <option value="Engine Service">Engine Service</option>
              <option value="Braking System">Braking System</option>
              <option value="Filters & Fluids">Filters &amp; Fluids</option>
              <option value="EV Thermal">EV Thermal</option>
              <option value="Suspension">Suspension</option>
              <option value="Electrical">Electrical</option>
            </SelectField>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="prt-brand">
              Brand / OEM <span className="text-destructive">*</span>
            </Label>
            <Input
              id="prt-brand"
              placeholder="Bosch / Brembo / Valeo"
              value={values.brand}
              onChange={(e) => updateField('brand', e.target.value)}
              aria-invalid={Boolean(errors.brand)}
              disabled={isSaving}
            />
            {errors.brand && <FieldError message={errors.brand} />}
          </div>
        </div>

        {/* Stock & Pricing */}
        <div className="grid grid-cols-1 gap-4 rounded-lg border border-border/80 bg-muted/25 p-4 sm:grid-cols-3">
          <div className="space-y-1.5">
            <Label htmlFor="prt-avail">
              Available Count <span className="text-destructive">*</span>
            </Label>
            <Input
              id="prt-avail"
              inputMode="numeric"
              placeholder="25"
              value={values.availableCount}
              onChange={(e) =>
                updateField('availableCount', e.target.value.replace(/\D/g, ''))
              }
              aria-invalid={Boolean(errors.availableCount)}
              disabled={isSaving}
            />
            {errors.availableCount && <FieldError message={errors.availableCount} />}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="prt-min">
              Min Count <span className="text-destructive">*</span>
            </Label>
            <Input
              id="prt-min"
              inputMode="numeric"
              value={values.minCount}
              onChange={(e) =>
                updateField('minCount', e.target.value.replace(/\D/g, ''))
              }
              aria-invalid={Boolean(errors.minCount)}
              disabled={isSaving}
            />
            {errors.minCount && <FieldError message={errors.minCount} />}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="prt-max">
              Max Count <span className="text-destructive">*</span>
            </Label>
            <Input
              id="prt-max"
              inputMode="numeric"
              value={values.maxCount}
              onChange={(e) =>
                updateField('maxCount', e.target.value.replace(/\D/g, ''))
              }
              aria-invalid={Boolean(errors.maxCount)}
              disabled={isSaving}
            />
            {errors.maxCount && <FieldError message={errors.maxCount} />}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="prt-buy">
              Purchasing Price (₹) <span className="text-destructive">*</span>
            </Label>
            <Input
              id="prt-buy"
              inputMode="numeric"
              placeholder="1450"
              value={values.purchasingPrice}
              onChange={(e) =>
                updateField('purchasingPrice', e.target.value.replace(/\D/g, ''))
              }
              aria-invalid={Boolean(errors.purchasingPrice)}
              disabled={isSaving}
            />
            {errors.purchasingPrice && (
              <FieldError message={errors.purchasingPrice} />
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="prt-sell">
              Selling Price (₹) <span className="text-destructive">*</span>
            </Label>
            <Input
              id="prt-sell"
              inputMode="numeric"
              placeholder="2150"
              value={values.sellingPrice}
              onChange={(e) =>
                updateField('sellingPrice', e.target.value.replace(/\D/g, ''))
              }
              aria-invalid={Boolean(errors.sellingPrice)}
              disabled={isSaving}
            />
            {errors.sellingPrice && <FieldError message={errors.sellingPrice} />}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="prt-bin">Bin Location</Label>
            <Input
              id="prt-bin"
              placeholder="Rack A-04 · Main Bay"
              value={values.binLocation}
              onChange={(e) => updateField('binLocation', e.target.value)}
              disabled={isSaving}
            />
          </div>
        </div>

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
                <span>Adding Spare Part...</span>
              </>
            ) : (
              'Add Spare Part'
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

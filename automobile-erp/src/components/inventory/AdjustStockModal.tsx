import { useState } from 'react'
import { AlertCircle, SlidersHorizontal } from 'lucide-react'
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
import { Spinner } from '@/components/ui/spinner'
import { cn } from '@/lib/utils'
import type { SparePartRecord, StockAdjustmentValues } from '@/types/spare-parts'

interface AdjustStockModalProps {
  part: SparePartRecord | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onAdjustPart: (
    partId: string,
    values: StockAdjustmentValues,
  ) => void | Promise<void>
}

export function AdjustStockModal({
  part,
  open,
  onOpenChange,
  onAdjustPart,
}: AdjustStockModalProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        {open && part && (
          <AdjustStockBody
            key={part.id}
            part={part}
            onClose={() => onOpenChange(false)}
            onAdjustPart={onAdjustPart}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}

function AdjustStockBody({
  part,
  onClose,
  onAdjustPart,
}: {
  part: SparePartRecord
  onClose: () => void
  onAdjustPart: (
    partId: string,
    values: StockAdjustmentValues,
  ) => void | Promise<void>
}) {
  const [values, setValues] = useState<StockAdjustmentValues>({
    mode: 'add',
    quantity: '0',
    minCount: String(part.minCount),
    maxCount: String(part.maxCount),
    purchasingPrice: String(part.purchasingPrice),
    sellingPrice: String(part.sellingPrice),
    reason: '',
  })
  const [error, setError] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  const qty = Number(values.quantity) || 0
  const projectedCount =
    values.mode === 'add'
      ? part.availableCount + qty
      : part.availableCount - qty

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')

    const min = Number(values.minCount)
    const max = Number(values.maxCount)
    const buy = Number(values.purchasingPrice)
    const sell = Number(values.sellingPrice)

    if (projectedCount < 0) {
      setError('Cannot deduct more than currently available stock.')
      return
    }
    if (Number.isNaN(min) || min < 0 || Number.isNaN(max) || max <= min) {
      setError('Max count must be greater than Min count.')
      return
    }
    if (Number.isNaN(buy) || buy <= 0 || Number.isNaN(sell) || sell < buy) {
      setError('Selling price must be greater than or equal to Purchasing price.')
      return
    }

    setIsSaving(true)
    try {
      await onAdjustPart(part.id, values)
      onClose()
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to adjust spare part.',
      )
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <>
      <DialogHeader>
        <div className="flex items-center gap-2">
          <span className="inline-flex size-8 items-center justify-center rounded-lg bg-[#175441]/10 text-[#175441]">
            <SlidersHorizontal className="size-4" aria-hidden="true" />
          </span>
          <div>
            <DialogTitle>Adjust Spare Part Stock</DialogTitle>
            <DialogDescription>
              {part.name} &bull; Barcode{' '}
              <span className="font-mono">{part.barcode}</span>
            </DialogDescription>
          </div>
        </div>
      </DialogHeader>

      <form onSubmit={(e) => void handleSubmit(e)} noValidate className="space-y-4">
        {error && (
          <p
            role="alert"
            className="flex items-center gap-1.5 rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800"
          >
            <AlertCircle className="size-4 shrink-0" />
            <span>{error}</span>
          </p>
        )}

        <div className="flex items-center justify-between rounded-lg border border-border bg-muted/30 px-4 py-3 text-xs">
          <div>
            <p className="text-muted-foreground">Current Available</p>
            <p className="font-mono text-lg font-bold text-foreground">
              {part.availableCount}
            </p>
          </div>
          <div className="text-right">
            <p className="text-muted-foreground">After Adjustment</p>
            <p
              className={cn(
                'font-mono text-lg font-bold',
                projectedCount < 0
                  ? 'text-destructive'
                  : projectedCount <= Number(values.minCount)
                    ? 'text-amber-700'
                    : 'text-[#175441]',
              )}
            >
              {projectedCount}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <Button
            type="button"
            variant={values.mode === 'add' ? 'default' : 'outline'}
            onClick={() => setValues((p) => ({ ...p, mode: 'add' }))}
            className={
              values.mode === 'add'
                ? 'bg-[#175441] text-white hover:bg-[#114233]'
                : ''
            }
          >
            + Add Stock
          </Button>
          <Button
            type="button"
            variant={values.mode === 'deduct' ? 'default' : 'outline'}
            onClick={() => setValues((p) => ({ ...p, mode: 'deduct' }))}
            className={
              values.mode === 'deduct'
                ? 'bg-amber-600 text-white hover:bg-amber-700'
                : ''
            }
          >
            - Deduct Stock
          </Button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="space-y-1.5">
            <Label htmlFor="adj-qty">Adjust Quantity</Label>
            <Input
              id="adj-qty"
              inputMode="numeric"
              value={values.quantity}
              onChange={(e) =>
                setValues((p) => ({
                  ...p,
                  quantity: e.target.value.replace(/\D/g, ''),
                }))
              }
              disabled={isSaving}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="adj-min">Min Count</Label>
            <Input
              id="adj-min"
              inputMode="numeric"
              value={values.minCount}
              onChange={(e) =>
                setValues((p) => ({
                  ...p,
                  minCount: e.target.value.replace(/\D/g, ''),
                }))
              }
              disabled={isSaving}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="adj-max">Max Count</Label>
            <Input
              id="adj-max"
              inputMode="numeric"
              value={values.maxCount}
              onChange={(e) =>
                setValues((p) => ({
                  ...p,
                  maxCount: e.target.value.replace(/\D/g, ''),
                }))
              }
              disabled={isSaving}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="adj-buy">Purchasing Price (₹)</Label>
            <Input
              id="adj-buy"
              inputMode="numeric"
              value={values.purchasingPrice}
              onChange={(e) =>
                setValues((p) => ({
                  ...p,
                  purchasingPrice: e.target.value.replace(/\D/g, ''),
                }))
              }
              disabled={isSaving}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="adj-sell">Selling Price (₹)</Label>
            <Input
              id="adj-sell"
              inputMode="numeric"
              value={values.sellingPrice}
              onChange={(e) =>
                setValues((p) => ({
                  ...p,
                  sellingPrice: e.target.value.replace(/\D/g, ''),
                }))
              }
              disabled={isSaving}
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="adj-reason">Adjustment Note</Label>
          <Input
            id="adj-reason"
            placeholder="e.g. Physical audit count, vendor GRN, damaged return..."
            value={values.reason}
            onChange={(e) => setValues((p) => ({ ...p, reason: e.target.value }))}
            disabled={isSaving}
          />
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
                <span>Updating...</span>
              </>
            ) : (
              'Save Adjustment'
            )}
          </Button>
        </DialogFooter>
      </form>
    </>
  )
}

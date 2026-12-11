import { useState, type FormEvent } from 'react'
import { AlertCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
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
import type {
  CreateStockRequestValues,
  SparePartRecord,
} from '@/types/spare-parts'

const CUSTOM_PART_SENTINEL = '__custom_part__'

interface RequestStockModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  parts: SparePartRecord[]
  availableBranches: string[]
  operatorName: string
  onSubmit: (values: CreateStockRequestValues) => Promise<void>
}

export function RequestStockModal({
  open,
  onOpenChange,
  parts,
  availableBranches,
  operatorName,
  onSubmit,
}: RequestStockModalProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="max-w-lg"
        onOpenAutoFocus={(e) => e.preventDefault()}
      >
        {open && (
          <RequestStockBody
            parts={parts}
            availableBranches={availableBranches}
            operatorName={operatorName}
            onClose={() => onOpenChange(false)}
            onSubmit={onSubmit}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}

function RequestStockBody({
  parts,
  availableBranches,
  operatorName,
  onClose,
  onSubmit,
}: {
  parts: SparePartRecord[]
  availableBranches: string[]
  operatorName: string
  onClose: () => void
  onSubmit: (values: CreateStockRequestValues) => Promise<void>
}) {
  const [partId, setPartId] = useState(
    parts[0]?.id ?? CUSTOM_PART_SENTINEL,
  )
  const [partName, setPartName] = useState(parts[0]?.name ?? '')
  const [barcode, setBarcode] = useState(parts[0]?.barcode ?? '')
  const [requestedQty, setRequestedQty] = useState('1')
  const [targetBranch, setTargetBranch] = useState(availableBranches[0] ?? '')
  const [priority, setPriority] = useState<'Urgent' | 'Standard'>('Standard')
  const [reason, setReason] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const handleSelectPart = (val: string) => {
    setPartId(val)
    if (val === CUSTOM_PART_SENTINEL) {
      setPartName('')
      setBarcode('')
      return
    }
    const found = parts.find((p) => p.id === val)
    if (found) {
      setPartName(found.name)
      setBarcode(found.barcode)
    }
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!partName.trim()) {
      setError('Spare part name is required.')
      return
    }
    if (!targetBranch.trim()) {
      setError('Target branch is required.')
      return
    }
    if ((Number(requestedQty) || 0) < 1) {
      setError('Quantity must be at least 1.')
      return
    }

    setSaving(true)
    setError(null)
    try {
      await onSubmit({
        partId: partId === CUSTOM_PART_SENTINEL ? '' : partId,
        partName: partName.trim(),
        barcode: barcode.trim(),
        requestedQty,
        targetBranch: targetBranch.trim(),
        priority,
        reason: reason.trim(),
        requestedBy: operatorName,
      })
      onClose()
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to submit stock request.',
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>Raise Stock Request</DialogTitle>
        <DialogDescription>
          Submit a spare part request to Super Admin. Once approved, it appears
          in Incoming Stock for you to accept or reject.
        </DialogDescription>
      </DialogHeader>
      <form onSubmit={handleSubmit} noValidate>
        <FieldGroup>
          {error && (
            <FieldError className="flex items-center gap-1.5">
              <AlertCircle className="size-4 shrink-0" />
              <span>{error}</span>
            </FieldError>
          )}
          {parts.length > 0 && (
            <Field>
              <FieldLabel htmlFor="req-part-select">
                Select Catalog Part
              </FieldLabel>
              <Select value={partId} onValueChange={handleSelectPart}>
                <SelectTrigger id="req-part-select">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {parts.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.name} ({p.availableCount} in stock)
                    </SelectItem>
                  ))}
                  <SelectItem value={CUSTOM_PART_SENTINEL}>
                    + Custom / Unlisted Part
                  </SelectItem>
                </SelectContent>
              </Select>
            </Field>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="req-part-name">Part Name *</FieldLabel>
              <Input
                id="req-part-name"
                value={partName}
                onChange={(e) => {
                  setPartName(e.target.value)
                  setError(null)
                }}
                placeholder="e.g. Bosch Oil Filter"
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="req-barcode">Barcode / SKU</FieldLabel>
              <Input
                id="req-barcode"
                value={barcode}
                onChange={(e) => setBarcode(e.target.value)}
                placeholder="Barcode or SKU"
                className="font-mono"
              />
            </Field>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Field>
              <FieldLabel htmlFor="req-qty">Quantity *</FieldLabel>
              <Input
                id="req-qty"
                type="number"
                min={1}
                value={requestedQty}
                onChange={(e) => setRequestedQty(e.target.value)}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="req-priority">Priority</FieldLabel>
              <Select
                value={priority}
                onValueChange={(v) => setPriority(v as 'Urgent' | 'Standard')}
              >
                <SelectTrigger id="req-priority">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Standard">Standard</SelectItem>
                  <SelectItem value="Urgent">Urgent</SelectItem>
                </SelectContent>
              </Select>
            </Field>
            <Field>
              <FieldLabel htmlFor="req-branch">Branch *</FieldLabel>
              <Input
                id="req-branch"
                value={targetBranch}
                onChange={(e) => setTargetBranch(e.target.value)}
                placeholder="Target branch"
              />
            </Field>
          </div>

          <Field>
            <FieldLabel htmlFor="req-reason">Request Reason / Notes</FieldLabel>
            <Textarea
              id="req-reason"
              rows={2}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Bay replenishment or urgent vehicle job requirement"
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
              Submit Request
            </Button>
          </DialogFooter>
        </FieldGroup>
      </form>
    </>
  )
}

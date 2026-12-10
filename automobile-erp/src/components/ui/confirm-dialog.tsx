import { useState } from 'react'
import { AlertCircle, AlertTriangle, LogOut, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Spinner } from '@/components/ui/spinner'

export type ConfirmDialogVariant = 'destructive' | 'warning' | 'default'
export type ConfirmDialogIcon = 'delete' | 'logout' | 'warning'

export interface ConfirmDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description: string
  confirmLabel?: string
  cancelLabel?: string
  variant?: ConfirmDialogVariant
  icon?: ConfirmDialogIcon
  isConfirming?: boolean
  onConfirm: () => void | Promise<void>
}

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'destructive',
  icon = 'warning',
  isConfirming = false,
  onConfirm,
}: ConfirmDialogProps) {
  const [internalBusy, setInternalBusy] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const busy = isConfirming || internalBusy

  const handleOpenChange = (nextOpen: boolean) => {
    if (busy) return
    if (!nextOpen) {
      setErrorMsg(null)
    }
    onOpenChange(nextOpen)
  }

  const handleConfirmClick = async () => {
    setErrorMsg(null)
    setInternalBusy(true)
    try {
      await onConfirm()
      onOpenChange(false)
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Action failed. Please try again.',
      )
    } finally {
      setInternalBusy(false)
    }
  }

  const IconComponent =
    icon === 'delete' ? Trash2 : icon === 'logout' ? LogOut : AlertTriangle

  const iconContainerClass =
    variant === 'destructive'
      ? 'bg-rose-50 text-rose-600 ring-1 ring-rose-200'
      : variant === 'warning'
        ? 'bg-amber-50 text-amber-600 ring-1 ring-amber-200'
        : 'bg-[#175441]/10 text-[#175441] ring-1 ring-[#175441]/20'

  const confirmButtonClass =
    variant === 'destructive'
      ? 'bg-rose-600 text-white hover:bg-rose-700'
      : variant === 'warning'
        ? 'bg-amber-600 text-white hover:bg-amber-700'
        : 'bg-[#175441] text-white hover:bg-[#114233]'

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <div className="flex items-start gap-3">
            <span
              className={`mt-0.5 inline-flex size-10 shrink-0 items-center justify-center rounded-full ${iconContainerClass}`}
            >
              <IconComponent className="size-5" aria-hidden="true" />
            </span>
            <div className="space-y-1.5 pr-4">
              <DialogTitle className="text-base">{title}</DialogTitle>
              <DialogDescription className="text-sm leading-relaxed">
                {description}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {errorMsg && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800"
          >
            <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
            <span>{errorMsg}</span>
          </div>
        )}

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={busy}
            onClick={() => handleOpenChange(false)}
          >
            {cancelLabel}
          </Button>
          <Button
            type="button"
            disabled={busy}
            onClick={() => void handleConfirmClick()}
            className={confirmButtonClass}
          >
            {busy ? (
              <>
                <Spinner />
                <span>Processing...</span>
              </>
            ) : (
              confirmLabel
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

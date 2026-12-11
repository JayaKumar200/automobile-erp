import { Barcode, Boxes, MapPin, SlidersHorizontal, Tag } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Progress } from '@/components/ui/progress'
import { Separator } from '@/components/ui/separator'
import type { SparePartRecord } from '@/types/spare-parts'

interface SparePartDetailsModalProps {
  part: SparePartRecord | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onOpenAdjust?: (part: SparePartRecord) => void
}

export function SparePartDetailsModal({
  part,
  open,
  onOpenChange,
  onOpenAdjust,
}: SparePartDetailsModalProps) {
  if (!part) return null

  const fillPct = Math.min(
    100,
    Math.round((part.availableCount / Math.max(1, part.maxCount)) * 100),
  )
  const margin = part.sellingPrice - part.purchasingPrice
  const marginPct =
    part.purchasingPrice > 0
      ? ((margin / part.purchasingPrice) * 100).toFixed(1)
      : '0.0'
  const isLow = part.availableCount <= part.minCount

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <div className="flex flex-wrap items-center gap-2 pr-6">
            <Badge variant={isLow ? 'destructive' : 'success'}>
              {isLow ? 'Low Stock' : 'In Stock'}
            </Badge>
            <span className="font-mono text-xs font-semibold text-muted-foreground">
              {part.sku}
            </span>
          </div>
          <DialogTitle className="pt-1">{part.name}</DialogTitle>
          <DialogDescription>
            {part.brand} &bull; {part.category}
          </DialogDescription>
        </DialogHeader>

        <Separator />

        <div className="space-y-4 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-lg border border-border/80 bg-muted/25 p-3">
              <p className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
                <Barcode className="size-3.5 text-[#175441]" />
                Barcode Number
              </p>
              <p className="mt-1 font-mono text-sm font-bold text-foreground">
                {part.barcode}
              </p>
            </div>
            <div className="rounded-lg border border-border/80 bg-muted/25 p-3">
              <p className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
                <MapPin className="size-3.5 text-[#175441]" />
                Bin Location
              </p>
              <p className="mt-1 text-sm font-semibold text-foreground">
                {part.binLocation}
              </p>
            </div>
          </div>

          <div className="space-y-2 rounded-lg border border-border/80 bg-card p-3.5">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 font-semibold text-foreground">
                <Boxes className="size-4 text-[#175441]" />
                Stock Capacity ({part.availableCount} / {part.maxCount})
              </span>
              <span className="font-mono font-bold text-[#175441]">
                Min: {part.minCount} &bull; Max: {part.maxCount}
              </span>
            </div>
            <Progress value={fillPct} />
          </div>

          <div className="grid grid-cols-3 gap-3 rounded-lg border border-border/80 bg-muted/25 p-3">
            <div>
              <p className="text-[11px] text-muted-foreground">Purchasing Price</p>
              <p className="mt-0.5 font-mono text-sm font-bold text-foreground">
                ₹{part.purchasingPrice.toLocaleString('en-IN')}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-muted-foreground">Selling Price</p>
              <p className="mt-0.5 font-mono text-sm font-bold text-[#175441]">
                ₹{part.sellingPrice.toLocaleString('en-IN')}
              </p>
            </div>
            <div>
              <p className="flex items-center gap-1 text-[11px] text-muted-foreground">
                <Tag className="size-3" /> Margin
              </p>
              <p className="mt-0.5 font-mono text-sm font-bold text-emerald-700">
                +{marginPct}%
              </p>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            Close
          </Button>
          {onOpenAdjust && (
            <Button
              type="button"
              onClick={() => {
                onOpenChange(false)
                onOpenAdjust(part)
              }}
              className="bg-[#175441] text-white hover:bg-[#114233]"
            >
              <SlidersHorizontal className="size-4" aria-hidden="true" />
              Adjust Spare Part
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

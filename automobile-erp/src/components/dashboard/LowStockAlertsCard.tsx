import { useState } from 'react'
import { Check } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { cn } from '@/lib/utils'
import type { LowStockAlertItem } from '@/types/dashboard'

interface LowStockAlertsCardProps {
  items: LowStockAlertItem[]
  onReorderAll?: () => void
}

export function LowStockAlertsCard({
  items,
  onReorderAll,
}: LowStockAlertsCardProps) {
  const [reorderedSkus, setReorderedSkus] = useState<string[]>([])

  const handleReorderItem = (sku: string) => {
    setReorderedSkus((prev) => (prev.includes(sku) ? prev : [...prev, sku]))
  }

  const handleReorderAll = () => {
    setReorderedSkus(items.map((item) => item.sku))
    onReorderAll?.()
  }

  return (
    <Card className="border-border/80">
      <CardHeader className="flex flex-row items-center justify-between gap-2 pb-3">
        <CardTitle className="text-base font-bold text-foreground">
          Low Stock Alerts
        </CardTitle>
        <Button
          type="button"
          variant="link"
          size="sm"
          onClick={handleReorderAll}
          className="h-auto p-0 text-xs font-semibold text-primary"
        >
          Reorder
        </Button>
      </CardHeader>

      <CardContent className="divide-y divide-border/70">
        {items.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            No low stock alerts right now.
          </p>
        ) : (
          items.map((part) => {
            const isCritical = part.inStock <= 3
            const isReordered = reorderedSkus.includes(part.sku)

            return (
              <div
                key={part.sku}
                className="flex items-center justify-between gap-3 py-3 first:pt-1 last:pb-1"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-foreground">
                    {part.name}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    {part.sku} &bull; {part.location}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleReorderItem(part.sku)}
                    title={
                      isReordered
                        ? 'Purchase request created'
                        : 'Click to request reorder'
                    }
                    className={cn(
                      'inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-bold tabular-nums transition-colors cursor-pointer',
                      isReordered
                        ? 'bg-emerald-50 text-emerald-700'
                        : isCritical
                          ? 'bg-rose-50 text-rose-700 hover:bg-rose-100'
                          : 'bg-amber-50 text-amber-700 hover:bg-amber-100',
                    )}
                  >
                    {isReordered && <Check className="size-3" aria-hidden="true" />}
                    {isReordered
                      ? 'Ordered'
                      : `${part.inStock} / ${part.reorderLevel}`}
                  </button>
                </div>
              </div>
            )
          })
        )}
      </CardContent>
    </Card>
  )
}

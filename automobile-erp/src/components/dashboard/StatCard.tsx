import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'
import type { KpiStat, KpiTone } from '@/types/dashboard'

interface StatCardProps {
  stat: KpiStat
}

const TONE_STYLES: Record<
  KpiTone,
  { iconBox: string; badge: string }
> = {
  success: {
    iconBox: 'bg-emerald-50 text-emerald-700',
    badge: 'bg-emerald-50 text-emerald-700',
  },
  info: {
    iconBox: 'bg-sky-50 text-sky-700',
    badge: 'bg-sky-50 text-sky-700',
  },
  warning: {
    iconBox: 'bg-amber-50 text-amber-700',
    badge: 'bg-amber-50 text-amber-700',
  },
  danger: {
    iconBox: 'bg-rose-50 text-rose-700',
    badge: 'bg-rose-50 text-rose-700',
  },
  neutral: {
    iconBox: 'bg-muted text-muted-foreground',
    badge: 'bg-muted text-muted-foreground',
  },
}

export function StatCard({ stat }: StatCardProps) {
  const Icon = stat.icon
  const styles = TONE_STYLES[stat.tone]

  return (
    <Card className="border-border/80 transition-shadow hover:shadow-sm">
      <CardContent className="flex flex-col justify-between gap-4 p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-medium text-muted-foreground sm:text-[13px]">
            {stat.title}
          </p>
          <span
            className={cn(
              'inline-flex size-8 shrink-0 items-center justify-center rounded-full',
              styles.iconBox,
            )}
          >
            <Icon className="size-4" aria-hidden="true" />
          </span>
        </div>

        <div className="flex items-baseline justify-between gap-2">
          <p className="text-xl font-bold tracking-tight text-foreground tabular-nums sm:text-2xl">
            {stat.value}
          </p>
          <span
            className={cn(
              'inline-flex shrink-0 items-center rounded-md px-2 py-0.5 text-[11px] font-semibold tabular-nums',
              styles.badge,
            )}
          >
            {stat.badgeText}
          </span>
        </div>
      </CardContent>
    </Card>
  )
}

import * as React from 'react'
import * as RechartsPrimitive from 'recharts'
import { cn } from '@/lib/utils'

export type ChartConfig = {
  [key: string]: {
    label?: React.ReactNode
    icon?: React.ComponentType
    color?: string
  }
}

interface ChartContextValue {
  config: ChartConfig
}

const ChartContext = React.createContext<ChartContextValue | null>(null)

function useChart() {
  const context = React.useContext(ChartContext)
  if (!context) {
    throw new Error('useChart must be used within a <ChartContainer />')
  }
  return context
}

interface ChartContainerProps extends React.ComponentProps<'div'> {
  config: ChartConfig
  children: React.ComponentProps<
    typeof RechartsPrimitive.ResponsiveContainer
  >['children']
}

const ChartContainer = React.forwardRef<HTMLDivElement, ChartContainerProps>(
  ({ id, className, children, config, ...props }, ref) => {
    const uniqueId = React.useId()
    const chartId = `chart-${id || uniqueId.replace(/:/g, '')}`

    const cssVars = React.useMemo(() => {
      const vars: Record<string, string> = {}
      Object.entries(config).forEach(([key, value]) => {
        if (value.color) {
          vars[`--color-${key}`] = value.color
        }
      })
      return vars as React.CSSProperties
    }, [config])

    return (
      <ChartContext.Provider value={{ config }}>
        <div
          data-chart={chartId}
          ref={ref}
          style={cssVars}
          className={cn(
            'flex aspect-video w-full justify-center text-xs [&_.recharts-cartesian-axis-tick_text]:fill-muted-foreground [&_.recharts-cartesian-grid_line]:stroke-border/60 [&_.recharts-curve.recharts-tooltip-cursor]:stroke-border [&_.recharts-surface]:outline-none',
            className,
          )}
          {...props}
        >
          <RechartsPrimitive.ResponsiveContainer width="100%" height="100%">
            {children}
          </RechartsPrimitive.ResponsiveContainer>
        </div>
      </ChartContext.Provider>
    )
  },
)
ChartContainer.displayName = 'ChartContainer'

const ChartTooltip = RechartsPrimitive.Tooltip

interface TooltipPayloadItem {
  name?: string | number
  dataKey?: string | number
  value?: string | number
  color?: string
  payload?: Record<string, unknown>
}

interface ChartTooltipContentProps extends React.ComponentProps<'div'> {
  active?: boolean
  payload?: TooltipPayloadItem[]
  label?: string | number
  hideLabel?: boolean
  indicator?: 'line' | 'dot'
  valueFormatter?: (value: number | string) => string
}

const ChartTooltipContent = React.forwardRef<HTMLDivElement, ChartTooltipContentProps>(
  (
    {
      active,
      payload,
      className,
      indicator = 'dot',
      hideLabel = false,
      label,
      valueFormatter,
    },
    ref,
  ) => {
    const { config } = useChart()

    if (!active || !payload?.length) {
      return null
    }

    return (
      <div
        ref={ref}
        className={cn(
          'grid min-w-[9rem] items-start gap-1.5 rounded-lg border border-border/80 bg-card px-3 py-2 text-xs text-card-foreground shadow-lg',
          className,
        )}
      >
        {!hideLabel && label !== undefined && (
          <div className="font-semibold text-foreground">{label}</div>
        )}
        <div className="grid gap-1">
          {payload.map((item, index) => {
            const key = String(item.dataKey || item.name || index)
            const itemConfig = config[key]
            const displayLabel = itemConfig?.label ?? item.name ?? key
            const indicatorColor = item.color || itemConfig?.color || 'var(--color-primary)'
            const displayValue =
              item.value !== undefined && valueFormatter
                ? valueFormatter(item.value)
                : item.value?.toLocaleString()

            return (
              <div key={key} className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-1.5 text-muted-foreground">
                  <span
                    className={cn(
                      'shrink-0 rounded-[2px]',
                      indicator === 'dot' ? 'size-2.5 rounded-full' : 'h-2.5 w-1',
                    )}
                    style={{ backgroundColor: indicatorColor }}
                  />
                  <span>{displayLabel}</span>
                </div>
                {displayValue !== undefined && (
                  <span className="font-semibold tabular-nums text-foreground">
                    {displayValue}
                  </span>
                )}
              </div>
            )
          })}
        </div>
      </div>
    )
  },
)
ChartTooltipContent.displayName = 'ChartTooltipContent'

const ChartLegend = RechartsPrimitive.Legend

interface LegendPayloadItem {
  value?: string
  dataKey?: string | number
  color?: string
}

interface ChartLegendContentProps extends React.ComponentProps<'div'> {
  payload?: LegendPayloadItem[]
}

const ChartLegendContent = React.forwardRef<HTMLDivElement, ChartLegendContentProps>(
  ({ className, payload }, ref) => {
    const { config } = useChart()

    if (!payload?.length) {
      return null
    }

    return (
      <div
        ref={ref}
        className={cn('flex flex-wrap items-center justify-center gap-4 pt-3', className)}
      >
        {payload.map((item, index) => {
          const key = String(item.dataKey || item.value || index)
          const itemConfig = config[key]
          const color = item.color || itemConfig?.color || 'var(--color-primary)'
          return (
            <div key={key} className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <span
                className="size-2.5 shrink-0 rounded-[2px]"
                style={{ backgroundColor: color }}
              />
              <span>{itemConfig?.label ?? item.value}</span>
            </div>
          )
        })}
      </div>
    )
  },
)
ChartLegendContent.displayName = 'ChartLegendContent'

export {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartLegend,
  ChartLegendContent,
}

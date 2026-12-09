import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@/components/ui/chart'
import type { MonthlyRevenuePoint } from '@/types/dashboard'

interface MonthlyRevenueChartCardProps {
  data: MonthlyRevenuePoint[]
  title?: string
  description?: string
}

const monthlyRevenueConfig = {
  service: {
    label: 'Service',
    color: '#175441',
  },
  partsAndSales: {
    label: 'Parts & Sales',
    color: '#2e8b6d',
  },
} satisfies ChartConfig

function formatLakhs(value: number | string) {
  const num = typeof value === 'number' ? value : Number(value)
  if (Number.isNaN(num)) return String(value)
  return `₹${(num / 100000).toFixed(0)}L`
}

function formatTooltipCurrency(value: number | string) {
  const num = typeof value === 'number' ? value : Number(value)
  if (Number.isNaN(num)) return String(value)
  return `₹${num.toLocaleString('en-IN')}`
}

export function MonthlyRevenueChartCard({
  data,
  title = 'Monthly Revenue Analytics',
  description = 'Service Labour, Spare Parts & Vehicle Sales (FY 2026)',
}: MonthlyRevenueChartCardProps) {
  return (
    <Card className="border-border/80">
      <CardHeader className="flex flex-col gap-3 pb-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <CardTitle className="text-base font-bold text-foreground">
            {title}
          </CardTitle>
          <CardDescription className="text-xs">{description}</CardDescription>
        </div>

        <div className="flex items-center gap-4 text-xs font-medium text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2.5 rounded-full bg-[#175441]" />
            Service
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2.5 rounded-full bg-[#2e8b6d]" />
            Parts &amp; Sales
          </span>
        </div>
      </CardHeader>

      <CardContent>
        <ChartContainer config={monthlyRevenueConfig} className="h-[265px] aspect-auto">
          <BarChart data={data} margin={{ top: 8, right: 12, left: -8, bottom: 0 }}>
            <CartesianGrid vertical={false} strokeDasharray="3 3" />
            <XAxis
              dataKey="month"
              tickLine={false}
              axisLine={false}
              tickMargin={10}
            />
            <YAxis
              tickLine={false}
              axisLine={false}
              width={52}
              tickFormatter={formatLakhs}
            />
            <ChartTooltip
              content={<ChartTooltipContent valueFormatter={formatTooltipCurrency} />}
            />
            <Bar
              dataKey="service"
              fill="var(--color-service)"
              radius={[4, 4, 0, 0]}
              barSize={22}
            />
            <Bar
              dataKey="partsAndSales"
              fill="var(--color-partsAndSales)"
              radius={[4, 4, 0, 0]}
              barSize={22}
            />
          </BarChart>
        </ChartContainer>
      </CardContent>
    </Card>
  )
}

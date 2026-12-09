import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from 'recharts'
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
import type { SalesExpensePoint } from '@/types/dashboard'

interface SalesVsExpensesChartCardProps {
  data: SalesExpensePoint[]
  title?: string
}

const salesExpensesConfig = {
  sales: {
    label: 'Sales',
    color: '#175441',
  },
  expenses: {
    label: 'Expenses',
    color: '#d97706',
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

export function SalesVsExpensesChartCard({
  data,
  title = 'Sales vs Expenses',
}: SalesVsExpensesChartCardProps) {
  const totalSales = data.reduce((sum, item) => sum + item.sales, 0)
  const totalExpenses = data.reduce((sum, item) => sum + item.expenses, 0)
  const marginPct =
    totalSales > 0 ? (((totalSales - totalExpenses) / totalSales) * 100).toFixed(1) : '0.0'

  return (
    <Card className="border-border/80">
      <CardHeader className="flex flex-col gap-3 pb-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <CardTitle className="text-base font-bold text-foreground">
            {title}
          </CardTitle>
          <CardDescription className="text-xs">
            Net Operating Margin:{' '}
            <span className="font-semibold text-[#175441]">{marginPct}%</span>
          </CardDescription>
        </div>

        <div className="flex items-center gap-4 text-xs font-medium text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-0.5 w-3 rounded-full bg-[#175441]" />
            Sales
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-0.5 w-3 border-b-2 border-dashed border-[#d97706]" />
            Expenses
          </span>
        </div>
      </CardHeader>

      <CardContent>
        <ChartContainer config={salesExpensesConfig} className="h-[265px] aspect-auto">
          <AreaChart data={data} margin={{ top: 8, right: 12, left: -8, bottom: 0 }}>
            <defs>
              <linearGradient id="fillSalesMargin" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="var(--color-sales)" stopOpacity={0.22} />
                <stop offset="95%" stopColor="var(--color-sales)" stopOpacity={0.01} />
              </linearGradient>
            </defs>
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
            <Area
              type="monotone"
              dataKey="sales"
              stroke="var(--color-sales)"
              strokeWidth={2.4}
              fill="url(#fillSalesMargin)"
            />
            <Area
              type="monotone"
              dataKey="expenses"
              stroke="var(--color-expenses)"
              strokeWidth={2}
              strokeDasharray="5 4"
              fill="transparent"
            />
          </AreaChart>
        </ChartContainer>
      </CardContent>
    </Card>
  )
}

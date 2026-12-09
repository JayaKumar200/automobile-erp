import { useState } from 'react'
import { format } from 'date-fns'
import { CalendarDays } from 'lucide-react'
import type { DateRange } from 'react-day-picker'
import { Button } from '@/components/ui/button'
import { Calendar } from '@/components/ui/calendar'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { cn } from '@/lib/utils'

interface DateRangePickerProps {
  value: DateRange | undefined
  onChange: (range: DateRange | undefined) => void
  isActive?: boolean
  onActivate?: () => void
  placeholder?: string
  className?: string
}

export function DateRangePicker({
  value,
  onChange,
  isActive = false,
  onActivate,
  placeholder = 'Custom Range',
  className,
}: DateRangePickerProps) {
  const [open, setOpen] = useState(false)

  const label = value?.from
    ? value.to
      ? `${format(value.from, 'LLL dd, y')} - ${format(value.to, 'LLL dd, y')}`
      : format(value.from, 'LLL dd, y')
    : placeholder

  return (
    <Popover
      open={open}
      onOpenChange={(nextOpen) => {
        setOpen(nextOpen)
        if (nextOpen) {
          onActivate?.()
        }
      }}
    >
      <PopoverTrigger asChild>
        <Button
          type="button"
          size="sm"
          variant={isActive ? 'default' : 'outline'}
          className={cn(
            'justify-start gap-1.5 text-left font-medium',
            isActive
              ? 'bg-[#175441] text-white hover:bg-[#114233]'
              : 'bg-card text-muted-foreground hover:text-foreground',
            className,
          )}
        >
          <CalendarDays className="size-3.5 shrink-0" aria-hidden="true" />
          <span>{label}</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <Calendar
          mode="range"
          defaultMonth={value?.from}
          selected={value}
          onSelect={(nextRange) => {
            onChange(nextRange)
            onActivate?.()
            if (nextRange?.from && nextRange?.to && nextRange.from !== nextRange.to) {
              setOpen(false)
            }
          }}
          numberOfMonths={2}
        />
        <div className="flex items-center justify-between border-t border-border px-3 py-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => onChange(undefined)}
            className="h-7 px-2 text-xs text-muted-foreground"
          >
            Clear
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={() => setOpen(false)}
            className="h-7 bg-[#175441] px-3 text-xs text-white hover:bg-[#114233]"
          >
            Apply
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  )
}

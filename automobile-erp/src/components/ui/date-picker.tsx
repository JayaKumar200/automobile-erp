import { useState } from 'react'
import { format } from 'date-fns'
import { CalendarDays } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Calendar } from '@/components/ui/calendar'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { cn } from '@/lib/utils'

interface DatePickerProps {
  id?: string
  value: string
  onChange: (isoDate: string) => void
  onBlur?: () => void
  placeholder?: string
  minDate?: string
  maxDate?: string
  allowClear?: boolean
  disabled?: boolean
  invalid?: boolean
  className?: string
  'aria-label'?: string
}

function parseIsoDate(iso?: string): Date | undefined {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso.trim())) return undefined
  const [year, month, day] = iso.trim().split('-').map(Number)
  const parsed = new Date(year, month - 1, day)
  if (
    Number.isNaN(parsed.getTime()) ||
    parsed.getFullYear() !== year ||
    parsed.getMonth() !== month - 1 ||
    parsed.getDate() !== day
  ) {
    return undefined
  }
  return parsed
}

export function DatePicker({
  id,
  value,
  onChange,
  onBlur,
  placeholder = 'Select date',
  minDate,
  maxDate,
  allowClear = false,
  disabled = false,
  invalid = false,
  className,
  'aria-label': ariaLabel,
}: DatePickerProps) {
  const [open, setOpen] = useState(false)

  const selectedDate = parseIsoDate(value)
  const parsedMin = parseIsoDate(minDate)
  const parsedMax = parseIsoDate(maxDate)

  const disabledMatcher =
    parsedMin || parsedMax
      ? (date: Date) => {
          const check = new Date(
            date.getFullYear(),
            date.getMonth(),
            date.getDate(),
          )
          if (parsedMin && check < parsedMin) return true
          if (parsedMax && check > parsedMax) return true
          return false
        }
      : undefined

  return (
    <Popover
      open={open}
      onOpenChange={(nextOpen) => {
        setOpen(nextOpen)
        if (!nextOpen) {
          onBlur?.()
        }
      }}
    >
      <PopoverTrigger asChild>
        <Button
          id={id}
          type="button"
          variant="outline"
          disabled={disabled}
          aria-label={ariaLabel}
          aria-invalid={invalid}
          className={cn(
            'h-10 w-full justify-start gap-2 rounded-md border-input bg-card px-3 py-2 text-left text-sm font-normal shadow-xs hover:bg-card focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-ring/30 aria-[invalid=true]:border-destructive aria-[invalid=true]:focus-visible:ring-destructive/25',
            selectedDate ? 'text-foreground' : 'text-muted-foreground',
            className,
          )}
        >
          <CalendarDays
            className="size-4 shrink-0 text-muted-foreground"
            aria-hidden="true"
          />
          <span className="truncate tabular-nums">
            {selectedDate ? format(selectedDate, 'dd MMM yyyy') : placeholder}
          </span>
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <Calendar
          mode="single"
          defaultMonth={selectedDate ?? parsedMin}
          selected={selectedDate}
          disabled={disabledMatcher}
          onSelect={(nextDate) => {
            if (!nextDate) return
            onChange(format(nextDate, 'yyyy-MM-dd'))
            setOpen(false)
          }}
        />
        <div className="flex items-center justify-between border-t border-border px-3 py-2">
          {allowClear ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                onChange('')
                setOpen(false)
              }}
              className="h-7 px-2 text-xs text-muted-foreground"
            >
              Clear
            </Button>
          ) : (
            <span />
          )}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              const today = new Date()
              if (disabledMatcher?.(today)) return
              onChange(format(today, 'yyyy-MM-dd'))
              setOpen(false)
            }}
            className="h-7 px-2.5 text-xs font-medium text-[#175441]"
          >
            Today
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  )
}

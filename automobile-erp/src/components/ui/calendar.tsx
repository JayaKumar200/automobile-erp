import * as React from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { DayPicker } from 'react-day-picker'
import { buttonVariants } from '@/components/ui/button-variants'
import { cn } from '@/lib/utils'

export type CalendarProps = React.ComponentProps<typeof DayPicker>

export function Calendar({
  className,
  classNames,
  showOutsideDays = true,
  ...props
}: CalendarProps) {
  return (
    <DayPicker
      showOutsideDays={showOutsideDays}
      className={cn('p-3', className)}
      classNames={{
        months: 'relative flex flex-col gap-4 sm:flex-row sm:gap-5',
        month: 'flex flex-col gap-3',
        month_caption: 'relative flex h-8 items-center justify-center',
        caption_label: 'text-sm font-semibold text-foreground',
        nav: 'absolute inset-x-0 top-0 z-10 flex items-center justify-between',
        button_previous: cn(
          buttonVariants({ variant: 'outline', size: 'icon' }),
          'size-7 bg-card p-0 text-muted-foreground hover:text-foreground',
        ),
        button_next: cn(
          buttonVariants({ variant: 'outline', size: 'icon' }),
          'size-7 bg-card p-0 text-muted-foreground hover:text-foreground',
        ),
        month_grid: 'w-full border-collapse',
        weekdays: 'flex',
        weekday:
          'w-9 text-center text-[11px] font-semibold uppercase text-muted-foreground',
        week: 'mt-1.5 flex w-full',
        day: 'relative p-0 text-center text-sm focus-within:relative focus-within:z-20',
        day_button: cn(
          buttonVariants({ variant: 'ghost' }),
          'size-9 p-0 font-normal text-foreground hover:bg-accent hover:text-accent-foreground aria-selected:opacity-100',
        ),
        range_start:
          'rounded-l-md bg-[#175441] text-white [&>button]:bg-[#175441] [&>button]:text-white [&>button]:hover:bg-[#175441]',
        range_end:
          'rounded-r-md bg-[#175441] text-white [&>button]:bg-[#175441] [&>button]:text-white [&>button]:hover:bg-[#175441]',
        range_middle:
          'bg-[#175441]/12 text-[#175441] [&>button]:bg-transparent [&>button]:text-[#175441] [&>button]:hover:bg-[#175441]/20',
        selected:
          '[&>button]:bg-[#175441] [&>button]:text-white [&>button]:hover:bg-[#175441]',
        today:
          '[&>button]:border [&>button]:border-[#175441]/40 [&>button]:font-semibold',
        outside:
          'text-muted-foreground/45 [&>button]:text-muted-foreground/45',
        disabled: 'text-muted-foreground opacity-40',
        hidden: 'invisible',
        ...classNames,
      }}
      components={{
        Chevron: ({ orientation, className: iconClass }) =>
          orientation === 'left' ? (
            <ChevronLeft className={cn('size-4', iconClass)} />
          ) : (
            <ChevronRight className={cn('size-4', iconClass)} />
          ),
      }}
      {...props}
    />
  )
}

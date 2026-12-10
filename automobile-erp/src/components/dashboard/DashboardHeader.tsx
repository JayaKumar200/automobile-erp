import { Bell, HelpCircle, Search } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Separator } from '@/components/ui/separator'
import { SidebarTrigger } from '@/components/ui/sidebar'

interface DashboardHeaderProps {
  userName: string
  profileImageUrl?: string | null
  notificationCount?: number
  searchQuery: string
  onSearchChange: (value: string) => void
  onOpenNotifications?: () => void
}

export function DashboardHeader({
  userName,
  profileImageUrl = null,
  notificationCount = 0,
  searchQuery,
  onSearchChange,
  onOpenNotifications,
}: DashboardHeaderProps) {
  return (
    <header className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-3 border-b border-border bg-card/95 px-4 py-2.5 backdrop-blur-xs sm:px-6">
      <div className="flex flex-1 items-center gap-3">
        <SidebarTrigger />
        <Separator orientation="vertical" className="h-5" />
        <div className="relative w-full max-w-sm">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search job cards, registration, VIN..."
            aria-label="Search job cards, registration, VIN"
            className="h-9 bg-muted/40 pl-9 text-xs"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Help center"
          className="hidden size-9 text-muted-foreground sm:inline-flex"
        >
          <HelpCircle className="size-4" />
        </Button>

        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Notifications"
          onClick={onOpenNotifications}
          className="relative size-9 text-muted-foreground"
        >
          <Bell className="size-4" />
          {notificationCount > 0 && (
            <span className="absolute top-1 right-1 inline-flex size-4 items-center justify-center rounded-full bg-rose-600 text-[10px] font-bold text-white">
              {notificationCount}
            </span>
          )}
        </Button>

        <Separator orientation="vertical" className="hidden h-5 sm:block" />

        <div className="hidden items-center gap-2 sm:flex">
          <span className="inline-flex size-8 items-center justify-center overflow-hidden rounded-full bg-[#175441] text-xs font-bold text-white">
            {profileImageUrl ? (
              <img
                src={profileImageUrl}
                alt={userName}
                className="size-full object-cover"
              />
            ) : (
              userName.slice(0, 2).toUpperCase()
            )}
          </span>
          <span className="text-xs font-semibold text-foreground">{userName}</span>
        </div>
      </div>
    </header>
  )
}

import { useState } from 'react'
import { ArrowRight, Bell, Search } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { Separator } from '@/components/ui/separator'
import { SidebarTrigger } from '@/components/ui/sidebar'
import type { ErpNotificationItem } from '@/types/notifications'

interface DashboardHeaderProps {
  userName: string
  profileImageUrl?: string | null
  notificationCount?: number
  notifications?: ErpNotificationItem[]
  searchQuery: string
  onSearchChange: (value: string) => void
  onOpenNotifications?: () => void
  onSelectNotification?: (item: ErpNotificationItem) => void
}

export function DashboardHeader({
  userName,
  profileImageUrl = null,
  notificationCount = 0,
  notifications = [],
  searchQuery,
  onSearchChange,
  onOpenNotifications,
  onSelectNotification,
}: DashboardHeaderProps) {
  const [notifOpen, setNotifOpen] = useState(false)
  const previewItems = notifications.slice(0, 5)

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

        <Popover open={notifOpen} onOpenChange={setNotifOpen}>
          <PopoverTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Notifications"
              className="relative size-9 text-muted-foreground"
            >
              <Bell className="size-4" />
              {notificationCount > 0 && (
                <span className="absolute top-1 right-1 inline-flex min-w-4 h-4 items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white">
                  {notificationCount > 99 ? '99+' : notificationCount}
                </span>
              )}
            </Button>
          </PopoverTrigger>
          <PopoverContent align="end" className="w-80 p-0">
            <div className="flex items-center justify-between border-b border-border px-3.5 py-2.5">
              <div className="flex items-center gap-2">
                <Bell className="size-4 text-[#175441]" />
                <span className="text-sm font-semibold text-foreground">
                  Notifications
                </span>
              </div>
              {notificationCount > 0 && (
                <Badge variant="destructive" className="text-[10px]">
                  {notificationCount} new
                </Badge>
              )}
            </div>

            <div className="max-h-72 divide-y divide-border overflow-y-auto">
              {previewItems.length === 0 ? (
                <p className="px-4 py-6 text-center text-xs text-muted-foreground">
                  No notifications yet.
                </p>
              ) : (
                previewItems.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setNotifOpen(false)
                      if (onSelectNotification) {
                        onSelectNotification(item)
                      } else {
                        onOpenNotifications?.()
                      }
                    }}
                    className={`flex w-full cursor-pointer items-start gap-2.5 px-3.5 py-2.5 text-left transition-colors hover:bg-muted/60 ${
                      !item.isRead ? 'bg-[#175441]/5' : ''
                    }`}
                  >
                    <span
                      className={`mt-1.5 size-2 shrink-0 rounded-full ${
                        !item.isRead ? 'bg-[#175441]' : 'bg-transparent'
                      }`}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-foreground">
                        {item.title}
                      </p>
                      <p className="mt-0.5 line-clamp-2 text-[11px] text-muted-foreground">
                        {item.message}
                      </p>
                    </div>
                  </button>
                ))
              )}
            </div>

            <div className="border-t border-border p-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setNotifOpen(false)
                  onOpenNotifications?.()
                }}
                className="w-full justify-between text-xs font-medium text-[#175441] hover:bg-[#175441]/10 hover:text-[#175441]"
              >
                <span>View all notifications</span>
                <ArrowRight className="size-3.5" />
              </Button>
            </div>
          </PopoverContent>
        </Popover>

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

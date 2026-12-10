import { useState } from 'react'
import { CarFront, ChevronDown, ChevronRight, LogOut } from 'lucide-react'
import { Spinner } from '@/components/ui/spinner'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
} from '@/components/ui/sidebar'
import { useSidebar } from '@/components/ui/sidebar-context'
import { cn } from '@/lib/utils'
import type { AuthenticatedUser } from '@/components/LoginPage'
import type { NavGroup } from '@/types/dashboard'

interface AppSidebarProps {
  navGroups: NavGroup[]
  activeItemId: string
  onSelectItem: (itemId: string) => void
  user: AuthenticatedUser
  brandName?: string
  brandTagline?: string
  logoUrl?: string | null
  profileImageUrl?: string | null
  notificationCount?: number
  onSignOut: () => void
  isSigningOut?: boolean
}

export function AppSidebar({
  navGroups,
  activeItemId,
  onSelectItem,
  user,
  brandName = 'Automobile ERP',
  brandTagline = 'Operations Suite',
  logoUrl = null,
  profileImageUrl = null,
  notificationCount = 0,
  onSignOut,
  isSigningOut = false,
}: AppSidebarProps) {
  const { state, isMobile, setOpenMobile } = useSidebar()
  const isCollapsed = !isMobile && state === 'collapsed'
  const [expandedParents, setExpandedParents] = useState<string[]>([
    'service-workshop',
  ])

  const handleSelect = (id: string) => {
    onSelectItem(id)
    if (isMobile) {
      setOpenMobile(false)
    }
  }

  const toggleParent = (id: string) => {
    setExpandedParents((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    )
  }

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="border-b border-sidebar-border px-3 py-3.5">
        <div className="flex items-center gap-3 overflow-hidden">
          <span className="inline-flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-white/20 bg-white/15 text-white">
            {logoUrl ? (
              <img
                src={logoUrl}
                alt={brandName}
                className="size-full object-cover"
              />
            ) : (
              <CarFront className="size-5" aria-hidden="true" />
            )}
          </span>
          {!isCollapsed && (
            <div className="min-w-0">
              <p className="truncate text-sm font-bold leading-tight text-white">
                {brandName}
              </p>
              <p className="truncate text-xs text-sidebar-foreground/75">
                {brandTagline}
              </p>
            </div>
          )}
        </div>
      </SidebarHeader>

      <SidebarContent>
        {navGroups.map((group) => (
          <SidebarGroup key={group.id}>
            <SidebarGroupContent>
              <SidebarMenu>
                {group.items.map((item) => {
                  const Icon = item.icon
                  const hasChildren = Boolean(item.children?.length)
                  const isParentExpanded = expandedParents.includes(item.id)
                  const isActive =
                    activeItemId === item.id ||
                    Boolean(item.children?.some((child) => child.id === activeItemId))

                  const badgeValue =
                    item.id === 'notifications' && notificationCount > 0
                      ? String(notificationCount)
                      : item.badge

                  return (
                    <SidebarMenuItem key={item.id}>
                      <SidebarMenuButton
                        type="button"
                        isActive={activeItemId === item.id || (isCollapsed && isActive)}
                        tooltip={item.label}
                        onClick={() => {
                          if (hasChildren && !isCollapsed) {
                            toggleParent(item.id)
                          } else {
                            handleSelect(item.id)
                          }
                        }}
                      >
                        <Icon aria-hidden="true" />
                        {!isCollapsed && (
                          <span className="flex-1 truncate">{item.label}</span>
                        )}
                        {!isCollapsed && badgeValue && (
                          <SidebarMenuBadge>{badgeValue}</SidebarMenuBadge>
                        )}
                        {!isCollapsed &&
                          hasChildren &&
                          (isParentExpanded ? (
                            <ChevronDown className="ml-auto size-3.5 opacity-75" />
                          ) : (
                            <ChevronRight className="ml-auto size-3.5 opacity-75" />
                          ))}
                      </SidebarMenuButton>

                      {!isCollapsed && hasChildren && isParentExpanded && (
                        <ul className="mt-1 ml-6 flex flex-col gap-0.5 border-l border-white/15 pl-3">
                          {item.children?.map((child) => {
                            const isChildActive = activeItemId === child.id
                            return (
                              <li key={child.id}>
                                <button
                                  type="button"
                                  onClick={() => handleSelect(child.id)}
                                  className={cn(
                                    'w-full cursor-pointer rounded-md px-2.5 py-1.5 text-left text-xs transition-colors',
                                    isChildActive
                                      ? 'bg-white/18 font-semibold text-white'
                                      : 'text-sidebar-foreground/75 hover:bg-white/10 hover:text-white',
                                  )}
                                >
                                  {child.label}
                                </button>
                              </li>
                            )
                          })}
                        </ul>
                      )}
                    </SidebarMenuItem>
                  )
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>

      <SidebarFooter className="border-t border-sidebar-border p-3">
        {!isCollapsed && (
          <div className="mb-1 flex items-center gap-2.5 rounded-lg bg-white/10 px-2.5 py-2">
            <span className="inline-flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-white text-xs font-bold text-[#175441]">
              {profileImageUrl ? (
                <img
                  src={profileImageUrl}
                  alt={user.name}
                  className="size-full object-cover"
                />
              ) : (
                user.name.slice(0, 2).toUpperCase()
              )}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-white">
                {user.name}
              </p>
              <p className="truncate text-[11px] text-sidebar-foreground/75">
                {user.role}
              </p>
            </div>
          </div>
        )}
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              type="button"
              tooltip={isSigningOut ? 'Signing Out...' : 'Sign Out'}
              disabled={isSigningOut}
              onClick={onSignOut}
              className="text-sidebar-foreground/90 hover:bg-white/15 hover:text-white disabled:opacity-70"
            >
              {isSigningOut ? (
                <Spinner aria-hidden="true" />
              ) : (
                <LogOut aria-hidden="true" />
              )}
              {!isCollapsed && (
                <span>{isSigningOut ? 'Signing Out...' : 'Sign Out'}</span>
              )}
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  )
}

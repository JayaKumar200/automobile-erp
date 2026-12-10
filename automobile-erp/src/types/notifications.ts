export type NotificationCategory =
  | 'Stock Request'
  | 'Incoming Stock'
  | 'Job Card'
  | 'Vehicle Sale'
  | 'Invoice'
  | 'Low Stock'
  | 'System'

export type NotificationSeverity = 'info' | 'success' | 'warning' | 'danger'

export const NOTIFICATION_CATEGORIES: NotificationCategory[] = [
  'Stock Request',
  'Incoming Stock',
  'Job Card',
  'Vehicle Sale',
  'Invoice',
  'Low Stock',
  'System',
]

export interface ErpNotificationItem {
  id: string
  title: string
  message: string
  category: NotificationCategory
  severity: NotificationSeverity
  targetRoles: string[]
  targetNavId: string
  referenceId: string
  actorName: string
  isRead: boolean
  createdAt: string
}

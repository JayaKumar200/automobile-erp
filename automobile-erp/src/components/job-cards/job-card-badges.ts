import type { JobCardPriority, JobCardWorkflowStatus } from '@/types/job-cards'

export function getJobCardStatusVariant(status: JobCardWorkflowStatus) {
  switch (status) {
    case 'Pending Approval':
      return 'warning'
    case 'In Service':
    case 'Quality Check':
      return 'info'
    case 'Parts Waiting':
    case 'Cancelled':
      return 'destructive'
    case 'Ready for Delivery':
    case 'Completed':
      return 'success'
  }
}

export function getJobCardPriorityVariant(priority: JobCardPriority) {
  switch (priority) {
    case 'Urgent':
      return 'destructive'
    case 'Express':
      return 'warning'
    case 'Normal':
      return 'secondary'
  }
}

import { useMemo, useState } from 'react'
import {
  AlertCircle,
  CheckCircle2,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  Trash2,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import { DataTablePagination } from '@/components/ui/data-table-pagination'
import { Input } from '@/components/ui/input'
import { SelectField } from '@/components/ui/select-field'
import { Spinner } from '@/components/ui/spinner'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { UserFormModal } from '@/components/users/UserFormModal'
import { ERP_MODULE_OPTIONS } from '@/data/users-data'
import { useDebounce } from '@/hooks/use-debounce'
import {
  EMPTY_SERVER_LIST,
  useServerFilteredList,
} from '@/hooks/use-server-filtered-list'
import { buildListQuery } from '@/lib/list-query'
import type {
  ErpUserFormValues,
  ErpUserRecord,
  RoleRecord,
  UserRole,
  UserStatus,
} from '@/types/users'

interface UsersManagementPageProps {
  users: ErpUserRecord[]
  roles: RoleRecord[]
  branchSuggestions?: string[]
  currentUserId?: string
  isLoading?: boolean
  loadError?: string | null
  globalSearchQuery?: string
  onRefresh?: () => Promise<void>
  onFilterUsers: (query: string) => Promise<ErpUserRecord[]>
  onSaveUser: (
    values: ErpUserFormValues,
    existingId?: string,
  ) => Promise<ErpUserRecord>
  onDeleteUser: (id: string) => Promise<void>
}

export function UsersManagementPage({
  users,
  roles,
  branchSuggestions = [],
  currentUserId,
  isLoading = false,
  loadError = null,
  globalSearchQuery = '',
  onRefresh,
  onFilterUsers,
  onSaveUser,
  onDeleteUser,
}: UsersManagementPageProps) {
  const [searchInput, setSearchInput] = useState('')
  const [roleFilter, setRoleFilter] = useState<'All' | UserRole>('All')
  const [statusFilter, setStatusFilter] = useState<'All' | UserStatus>('All')
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)

  const [formOpen, setFormOpen] = useState(false)
  const [editingUser, setEditingUser] = useState<ErpUserRecord | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<ErpUserRecord | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  const debouncedSearch = useDebounce(searchInput, 300)
  const debouncedGlobal = useDebounce(globalSearchQuery, 300)
  const effectiveSearch = (debouncedSearch || debouncedGlobal).trim().toLowerCase()

  const moduleLabelMap = useMemo(() => {
    return Object.fromEntries(ERP_MODULE_OPTIONS.map((m) => [m.id, m.label]))
  }, [])

  const filterQuery = buildListQuery({
    search: effectiveSearch,
    role: roleFilter,
    status: statusFilter,
  })
  const { items: filteredResults, error: filterError } = useServerFilteredList(
    users,
    filterQuery,
    onFilterUsers,
  )
  const filteredUsers = filteredResults ?? EMPTY_SERVER_LIST

  const totalPages = Math.max(1, Math.ceil(filteredUsers.length / pageSize))
  const safePage = Math.min(currentPage, totalPages)

  const paginatedUsers = useMemo(() => {
    const start = (safePage - 1) * pageSize
    return filteredUsers.slice(start, start + pageSize)
  }, [filteredUsers, safePage, pageSize])

  const handleSubmitUser = async (
    values: ErpUserFormValues,
    existingId?: string,
  ) => {
    const saved = await onSaveUser(values, existingId)
    if (!existingId) {
      setCurrentPage(1)
    }
    setToast(
      existingId
        ? `Updated ${saved.name} (${saved.email}) with ${saved.allowedModules.length} accessible modules.`
        : `Created user ${saved.name} (${saved.email}) in database with ${saved.allowedModules.length} enabled modules.`,
    )
  }

  const hasFilters =
    Boolean(searchInput) || roleFilter !== 'All' || statusFilter !== 'All'

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-semibold tracking-tight text-foreground">
              User &amp; Role Management
            </h1>
            <Badge variant="info" className="gap-1">
              <ShieldCheck className="size-3" />
              Super Admin
            </Badge>
          </div>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Manage staff accounts and module access permissions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onRefresh && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isLoading}
              onClick={() => void onRefresh()}
              className="gap-1.5"
            >
              <RefreshCw
                className={`size-4 ${isLoading ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              Refresh
            </Button>
          )}
          <Button
            type="button"
            onClick={() => {
              setEditingUser(null)
              setFormOpen(true)
            }}
            className="w-fit bg-[#175441] font-medium text-white hover:bg-[#114233]"
          >
            <Plus className="size-4" aria-hidden="true" />
            Create User
          </Button>
        </div>
      </div>

      {loadError && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-800"
        >
          <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
          <span>{loadError}</span>
        </div>
      )}
      {filterError && (
        <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-800">
          {filterError}
        </div>
      )}

      {toast && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-900"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="size-4 text-emerald-700" aria-hidden="true" />
            <span>{toast}</span>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setToast(null)}
            className="h-7 px-2 text-xs text-emerald-800"
          >
            Dismiss
          </Button>
        </div>
      )}

      <Card className="border-border/80">
        <CardHeader className="space-y-4 pb-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="text-base font-semibold text-foreground">
              ERP Staff &amp; Module Permissions ({filteredUsers.length})
            </CardTitle>
            {hasFilters && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setSearchInput('')
                  setRoleFilter('All')
                  setStatusFilter('All')
                  setCurrentPage(1)
                }}
                className="h-8 gap-1.5 text-xs text-muted-foreground"
              >
                <RotateCcw className="size-3.5" />
                Reset filters
              </Button>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="relative flex items-center">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute left-3 size-4 text-muted-foreground"
              />
              <Input
                type="search"
                value={searchInput}
                onChange={(e) => {
                  setSearchInput(e.target.value)
                  setCurrentPage(1)
                }}
                placeholder="Search user name, ID, email, branch..."
                aria-label="Search users"
                className="h-10 pl-9 text-sm"
              />
            </div>

            <SelectField
              aria-label="Filter by role"
              value={roleFilter}
              onChange={(e) => {
                setRoleFilter(e.target.value)
                setCurrentPage(1)
              }}
              className="h-10 text-sm"
            >
              <option value="All">All Roles</option>
              {roles.map((role) => (
                <option key={role.id} value={role.name}>
                  {role.name}
                </option>
              ))}
            </SelectField>

            <SelectField
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as 'All' | UserStatus)
                setCurrentPage(1)
              }}
              className="h-10 text-sm"
            >
              <option value="All">All Statuses</option>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </SelectField>
          </div>
        </CardHeader>

        <CardContent className="px-4 pb-5 sm:px-6">
          {isLoading ? (
            <div className="flex items-center justify-center gap-2 py-12 text-sm text-muted-foreground">
              <Spinner className="size-4" />
              Loading users from database...
            </div>
          ) : (
          <>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>User</TableHead>
                <TableHead>Role &amp; Branch</TableHead>
                <TableHead className="hidden lg:table-cell">
                  Assigned Modules
                </TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginatedUsers.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={5}
                    className="py-10 text-center text-sm text-muted-foreground"
                  >
                    No users match the selected filters.
                  </TableCell>
                </TableRow>
              ) : (
                paginatedUsers.map((u) => {
                  const previewModules = u.allowedModules.slice(0, 3)
                  const remainingCount =
                    u.allowedModules.length - previewModules.length
                  return (
                    <TableRow
                      key={u.id}
                      onClick={() => {
                        setEditingUser(u)
                        setFormOpen(true)
                      }}
                      className="cursor-pointer"
                    >
                      <TableCell>
                        <div className="font-medium text-foreground">{u.name}</div>
                        <div className="text-xs text-muted-foreground">
                          <span className="font-mono text-primary">{u.id}</span>{' '}
                          &bull; {u.email}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="font-medium text-foreground">{u.role}</div>
                        <div className="text-xs text-muted-foreground">
                          {u.branch}
                        </div>
                      </TableCell>
                      <TableCell className="hidden lg:table-cell">
                        <div className="flex flex-wrap gap-1">
                          {previewModules.map((modId) => (
                            <Badge key={modId} variant="secondary" className="text-xs">
                              {moduleLabelMap[modId] ?? modId}
                            </Badge>
                          ))}
                          {remainingCount > 0 && (
                            <Badge variant="outline" className="text-xs">
                              +{remainingCount} more
                            </Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        <Badge
                          variant={u.status === 'Active' ? 'success' : 'secondary'}
                        >
                          {u.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-right">
                        <div className="inline-flex items-center justify-end gap-1">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            aria-label={`Edit ${u.name}`}
                            onClick={(e) => {
                              e.stopPropagation()
                              setEditingUser(u)
                              setFormOpen(true)
                            }}
                            className="size-8 text-muted-foreground hover:text-primary"
                          >
                            <Pencil className="size-4" />
                          </Button>
                          {u.id !== currentUserId && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              aria-label={`Delete ${u.name}`}
                              onClick={(e) => {
                                e.stopPropagation()
                                setDeleteTarget(u)
                              }}
                              className="size-8 text-muted-foreground hover:text-destructive"
                            >
                              <Trash2 className="size-4" />
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  )
                })
              )}
            </TableBody>
          </Table>

          <DataTablePagination
            currentPage={safePage}
            totalPages={totalPages}
            totalItems={filteredUsers.length}
            pageSize={pageSize}
            onPageChange={setCurrentPage}
            onPageSizeChange={(size) => {
              setPageSize(size)
              setCurrentPage(1)
            }}
            itemLabel="users"
          />
          </>
          )}
        </CardContent>
      </Card>

      <UserFormModal
        open={formOpen}
        onOpenChange={setFormOpen}
        roles={roles}
        branchSuggestions={branchSuggestions}
        initialUser={editingUser}
        onSubmitUser={handleSubmitUser}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null)
        }}
        title="Delete User Account?"
        description={
          deleteTarget
            ? `Are you sure you want to permanently remove "${deleteTarget.name}" (${deleteTarget.email}) from the database? They will no longer be able to sign in.`
            : ''
        }
        confirmLabel="Delete User"
        variant="destructive"
        icon="delete"
        onConfirm={async () => {
          if (!deleteTarget) return
          await onDeleteUser(deleteTarget.id)
          setToast(`Deleted user ${deleteTarget.name} (${deleteTarget.email}).`)
        }}
      />
    </div>
  )
}

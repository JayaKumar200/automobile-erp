import { useMemo, useState } from 'react'
import {
  CheckCircle2,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  ShieldCheck,
  Trash2,
} from 'lucide-react'
import { RoleFormModal } from '@/components/roles/RoleFormModal'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { DataTablePagination } from '@/components/ui/data-table-pagination'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import { Input } from '@/components/ui/input'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { ERP_MODULE_OPTIONS } from '@/data/users-data'
import { useDebounce } from '@/hooks/use-debounce'
import {
  EMPTY_SERVER_LIST,
  useServerFilteredList,
} from '@/hooks/use-server-filtered-list'
import { buildListQuery } from '@/lib/list-query'
import type { RoleFormValues, RoleRecord } from '@/types/users'

interface RoleManagementPageProps {
  roles: RoleRecord[]
  globalSearchQuery?: string
  onFilterRoles: (query: string) => Promise<RoleRecord[]>
  onSaveRole: (
    values: RoleFormValues,
    existingId?: string,
  ) => void | Promise<void>
  onDeleteRole: (roleId: string) => void | Promise<void>
}

export function RoleManagementPage({
  roles,
  globalSearchQuery = '',
  onFilterRoles,
  onSaveRole,
  onDeleteRole,
}: RoleManagementPageProps) {
  const [searchInput, setSearchInput] = useState('')
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)

  const [formOpen, setFormOpen] = useState(false)
  const [editingRole, setEditingRole] = useState<RoleRecord | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<RoleRecord | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  const debouncedSearch = useDebounce(searchInput, 300)
  const debouncedGlobal = useDebounce(globalSearchQuery, 300)
  const effectiveSearch = (debouncedSearch || debouncedGlobal).trim().toLowerCase()

  const moduleLabelMap = useMemo(() => {
    return Object.fromEntries(ERP_MODULE_OPTIONS.map((m) => [m.id, m.label]))
  }, [])

  const filterQuery = buildListQuery({ search: effectiveSearch })
  const { items: filteredResults, error: filterError } = useServerFilteredList(
    roles,
    filterQuery,
    onFilterRoles,
  )
  const filteredRoles = filteredResults ?? EMPTY_SERVER_LIST

  const totalPages = Math.max(1, Math.ceil(filteredRoles.length / pageSize))
  const safePage = Math.min(currentPage, totalPages)

  const paginatedRoles = useMemo(() => {
    const start = (safePage - 1) * pageSize
    return filteredRoles.slice(start, start + pageSize)
  }, [filteredRoles, safePage, pageSize])

  return (
    <div className="flex flex-col gap-5">
    {filterError && (
      <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-800">
        {filterError}
      </div>
    )}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-semibold tracking-tight text-foreground">
              Role Management
            </h1>
            <Badge variant="info" className="gap-1">
              <ShieldCheck className="size-3" />
              Super Admin
            </Badge>
          </div>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Manage the 4 default ERP roles or create custom roles with module access permissions.
          </p>
        </div>

        <Button
          type="button"
          onClick={() => {
            setEditingRole(null)
            setFormOpen(true)
          }}
          className="w-fit bg-[#175441] font-medium text-white hover:bg-[#114233]"
        >
          <Plus className="size-4" aria-hidden="true" />
          Create Custom Role
        </Button>
      </div>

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
              Roles &amp; Default Module Permissions ({filteredRoles.length})
            </CardTitle>
            {searchInput && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setSearchInput('')
                  setCurrentPage(1)
                }}
                className="h-8 gap-1.5 text-xs text-muted-foreground"
              >
                <RotateCcw className="size-3.5" />
                Reset
              </Button>
            )}
          </div>

          <div className="relative flex max-w-md items-center">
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
              placeholder="Search role name or description..."
              aria-label="Search roles"
              className="h-10 pl-9 text-sm"
            />
          </div>
        </CardHeader>

        <CardContent className="px-4 pb-5 sm:px-6">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Role</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Visible Modules</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginatedRoles.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={4}
                    className="py-10 text-center text-sm text-muted-foreground"
                  >
                    No roles match your search.
                  </TableCell>
                </TableRow>
              ) : (
                paginatedRoles.map((role) => (
                  <TableRow
                    key={role.id}
                    onClick={() => {
                      if (!role.isDefault) {
                        setEditingRole(role)
                        setFormOpen(true)
                      }
                    }}
                    className={role.isDefault ? '' : 'cursor-pointer'}
                  >
                    <TableCell>
                      <div className="font-medium text-foreground">
                        {role.name}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        <span className="font-mono text-primary">{role.id}</span>{' '}
                        &bull; {role.description}
                      </div>
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      <Badge variant={role.isDefault ? 'secondary' : 'info'}>
                        {role.isDefault ? 'Default' : 'Custom'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1.5">
                        {role.modules.length === ERP_MODULE_OPTIONS.length ? (
                          <Badge variant="success">
                            All Modules ({role.modules.length})
                          </Badge>
                        ) : (
                          role.modules.map((modId) => (
                            <Badge key={modId} variant="outline" className="text-xs">
                              {moduleLabelMap[modId] ?? modId}
                            </Badge>
                          ))
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-right">
                      {role.isDefault ? (
                        <span className="text-xs text-muted-foreground">
                          Default Role
                        </span>
                      ) : (
                        <div className="inline-flex items-center gap-1">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            aria-label={`Edit ${role.name}`}
                            onClick={(e) => {
                              e.stopPropagation()
                              setEditingRole(role)
                              setFormOpen(true)
                            }}
                            className="size-8 text-muted-foreground hover:text-primary"
                          >
                            <Pencil className="size-4" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            aria-label={`Delete ${role.name}`}
                            onClick={(e) => {
                              e.stopPropagation()
                              setDeleteTarget(role)
                            }}
                            className="size-8 text-muted-foreground hover:text-destructive"
                          >
                            <Trash2 className="size-4" />
                          </Button>
                        </div>
                      )}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>

          <DataTablePagination
            currentPage={safePage}
            totalPages={totalPages}
            totalItems={filteredRoles.length}
            pageSize={pageSize}
            onPageChange={setCurrentPage}
            onPageSizeChange={(size) => {
              setPageSize(size)
              setCurrentPage(1)
            }}
            itemLabel="roles"
          />
        </CardContent>
      </Card>

      <RoleFormModal
        open={formOpen}
        onOpenChange={setFormOpen}
        initialRole={editingRole}
        existingRoleNames={roles.map((r) => r.name)}
        onSubmitRole={async (values, existingId) => {
          await onSaveRole(values, existingId)
          setToast(
            existingId
              ? `Updated permissions for ${values.name}.`
              : `Created custom role ${values.name} with ${values.modules.length} modules.`,
          )
        }}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null)
        }}
        title="Delete Custom Role?"
        description={
          deleteTarget
            ? `Are you sure you want to delete custom role "${deleteTarget.name}"? Users assigned to this role may lose module permissions.`
            : ''
        }
        confirmLabel="Delete Role"
        variant="destructive"
        icon="delete"
        onConfirm={async () => {
          if (!deleteTarget) return
          await onDeleteRole(deleteTarget.id)
          setToast(`Removed custom role ${deleteTarget.name}.`)
        }}
      />
    </div>
  )
}

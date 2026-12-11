import { useState } from 'react'
import { AlertCircle, Check, KeyRound } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Spinner } from '@/components/ui/spinner'
import {
  ALL_ERP_MODULE_IDS,
  ERP_MODULE_OPTIONS,
} from '@/data/users-data'
import { cn } from '@/lib/utils'
import type { RoleFormValues, RoleRecord } from '@/types/users'

interface RoleFormModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  initialRole?: RoleRecord | null
  existingRoleNames: string[]
  onSubmitRole: (
    values: RoleFormValues,
    existingId?: string,
  ) => void | Promise<void>
}

export function RoleFormModal({
  open,
  onOpenChange,
  initialRole,
  existingRoleNames,
  onSubmitRole,
}: RoleFormModalProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        {open && (
          <RoleFormBody
            key={initialRole?.id ?? 'new-role'}
            initialRole={initialRole}
            existingRoleNames={existingRoleNames}
            onClose={() => onOpenChange(false)}
            onSubmitRole={onSubmitRole}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}

function RoleFormBody({
  initialRole,
  existingRoleNames,
  onClose,
  onSubmitRole,
}: {
  initialRole?: RoleRecord | null
  existingRoleNames: string[]
  onClose: () => void
  onSubmitRole: (
    values: RoleFormValues,
    existingId?: string,
  ) => void | Promise<void>
}) {
  const isEditMode = Boolean(initialRole)
  const [values, setValues] = useState<RoleFormValues>(() =>
    initialRole
      ? {
          name: initialRole.name,
          description: initialRole.description,
          modules: [...initialRole.modules],
        }
      : {
          name: '',
          description: '',
          modules: ['notifications'],
        },
  )
  const [errors, setErrors] = useState<{
    name?: string
    modules?: string
  }>({})
  const [isSaving, setIsSaving] = useState(false)

  const toggleModule = (moduleId: string) => {
    setValues((prev) => {
      const exists = prev.modules.includes(moduleId)
      return {
        ...prev,
        modules: exists
          ? prev.modules.filter((id) => id !== moduleId)
          : [...prev.modules, moduleId],
      }
    })
    setErrors((prev) => ({ ...prev, modules: undefined }))
  }

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const nextErrors: { name?: string; modules?: string } = {}
    const trimmedName = values.name.trim()

    if (!trimmedName || trimmedName.length < 2) {
      nextErrors.name = 'Role name must be at least 2 characters.'
    } else {
      const duplicate = existingRoleNames.some(
        (existing) =>
          existing.toLowerCase() === trimmedName.toLowerCase() &&
          existing.toLowerCase() !== initialRole?.name.toLowerCase(),
      )
      if (duplicate) {
        nextErrors.name = 'A role with this name already exists.'
      }
    }

    if (values.modules.length === 0) {
      nextErrors.modules = 'Select at least one module permission for this role.'
    }

    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    setIsSaving(true)
    try {
      await onSubmitRole(
        {
          name: trimmedName,
          description:
            values.description.trim() ||
            `Custom module access profile for ${trimmedName}.`,
          modules: values.modules,
        },
        initialRole?.id,
      )
      onClose()
    } catch (err) {
      setErrors({
        name:
          err instanceof Error ? err.message : 'Failed to save role in database.',
      })
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <>
      <DialogHeader>
        <div className="flex items-center gap-2">
          <span className="inline-flex size-8 items-center justify-center rounded-lg bg-[#175441]/10 text-[#175441]">
            <KeyRound className="size-4" aria-hidden="true" />
          </span>
          <div>
            <DialogTitle>
              {isEditMode ? `Edit Role (${initialRole?.name})` : 'Create Custom Role'}
            </DialogTitle>
            <DialogDescription>
              Define which ERP modules are visible when this role is assigned to a user.
            </DialogDescription>
          </div>
        </div>
      </DialogHeader>

      <form onSubmit={(e) => void handleSubmit(e)} noValidate className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="role-name">
              Role Name <span className="text-destructive">*</span>
            </Label>
            <Input
              id="role-name"
              placeholder="e.g. Billing Executive"
              value={values.name}
              onChange={(e) => {
                setValues((p) => ({ ...p, name: e.target.value }))
                setErrors((p) => ({ ...p, name: undefined }))
              }}
              aria-invalid={Boolean(errors.name)}
              disabled={isSaving || Boolean(initialRole?.isDefault)}
            />
            {errors.name && (
              <p
                role="alert"
                className="flex items-center gap-1.5 text-xs font-medium text-destructive"
              >
                <AlertCircle className="size-3.5 shrink-0" />
                <span>{errors.name}</span>
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="role-desc">Description</Label>
            <Input
              id="role-desc"
              placeholder="Brief scope of responsibilities"
              value={values.description}
              onChange={(e) =>
                setValues((p) => ({ ...p, description: e.target.value }))
              }
              disabled={isSaving}
            />
          </div>
        </div>

        <div className="space-y-3 rounded-lg border border-border/80 bg-muted/25 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-semibold text-foreground">
                Module Permissions ({values.modules.length}/{ERP_MODULE_OPTIONS.length})
              </p>
              <p className="text-xs text-muted-foreground">
                Selected modules become the default permissions when creating a user with this role.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  setValues((p) => ({ ...p, modules: [...ALL_ERP_MODULE_IDS] }))
                }
                className="h-7 px-2.5 text-xs"
              >
                Select All
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setValues((p) => ({ ...p, modules: [] }))}
                className="h-7 px-2.5 text-xs text-muted-foreground"
              >
                Clear
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {ERP_MODULE_OPTIONS.map((mod) => {
              const checked = values.modules.includes(mod.id)
              return (
                <button
                  key={mod.id}
                  type="button"
                  onClick={() => toggleModule(mod.id)}
                  className={cn(
                    'flex cursor-pointer items-center gap-2 rounded-md border px-2.5 py-2 text-left text-xs font-medium transition-colors',
                    checked
                      ? 'border-[#175441] bg-[#175441]/10 text-[#175441]'
                      : 'border-border bg-card text-muted-foreground hover:border-primary/40',
                  )}
                >
                  <span
                    className={cn(
                      'inline-flex size-4 shrink-0 items-center justify-center rounded border',
                      checked
                        ? 'border-[#175441] bg-[#175441] text-white'
                        : 'border-input bg-card',
                    )}
                  >
                    {checked && <Check className="size-3" />}
                  </span>
                  <span className="truncate">{mod.label}</span>
                </button>
              )
            })}
          </div>

          {errors.modules && (
            <p
              role="alert"
              className="flex items-center gap-1.5 text-xs font-medium text-destructive"
            >
              <AlertCircle className="size-3.5 shrink-0" />
              <span>{errors.modules}</span>
            </p>
          )}
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" disabled={isSaving} onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={isSaving}
            className="bg-[#175441] text-white hover:bg-[#114233]"
          >
            {isSaving ? (
              <>
                <Spinner />
                <span>{isEditMode ? 'Updating...' : 'Creating...'}</span>
              </>
            ) : isEditMode ? (
              'Update Role'
            ) : (
              'Create Role'
            )}
          </Button>
        </DialogFooter>
      </form>
    </>
  )
}

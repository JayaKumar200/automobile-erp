import { useState } from 'react'
import { AlertCircle, Check, Eye, EyeOff, ShieldCheck } from 'lucide-react'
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
import { SelectField } from '@/components/ui/select-field'
import { Spinner } from '@/components/ui/spinner'
import {
  ALL_ERP_MODULE_IDS,
  ERP_MODULE_OPTIONS,
  getDefaultModulesForRole,
} from '@/data/users-data'
import { cn } from '@/lib/utils'
import type {
  ErpUserFormValues,
  ErpUserRecord,
  RoleRecord,
  UserRole,
  UserStatus,
} from '@/types/users'

interface UserFormModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  roles: RoleRecord[]
  branchSuggestions: string[]
  initialUser?: ErpUserRecord | null
  onSubmitUser: (
    values: ErpUserFormValues,
    existingId?: string,
  ) => void | Promise<void>
}

type UserFormErrors = Partial<Record<keyof ErpUserFormValues, string>>

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function createInitialValues(
  roles: RoleRecord[],
  branchSuggestions: string[],
  user?: ErpUserRecord | null,
): ErpUserFormValues {
  if (!user) {
    const fallbackRole = roles[1]?.name ?? roles[0]?.name ?? 'Service Manager'
    return {
      name: '',
      email: '',
      mobile: '',
      role: fallbackRole,
      branch: branchSuggestions[0] ?? '',
      status: 'Active',
      password: '',
      allowedModules: getDefaultModulesForRole(fallbackRole, roles),
    }
  }

  return {
    name: user.name,
    email: user.email,
    mobile: user.mobile,
    role: user.role,
    branch: user.branch,
    status: user.status,
    password: '',
    allowedModules: [...user.allowedModules],
  }
}

function validateUserForm(
  values: ErpUserFormValues,
  isEditMode: boolean,
): UserFormErrors {
  const errors: UserFormErrors = {}
  if (!values.name.trim() || values.name.trim().length < 2) {
    errors.name = 'Full name must be at least 2 characters.'
  }
  if (!values.email.trim() || !EMAIL_REGEX.test(values.email.trim())) {
    errors.email = 'Enter a valid work email address.'
  }
  const digits = values.mobile.replace(/\D/g, '')
  if (!/^\d{10}$/.test(digits)) {
    errors.mobile = 'Enter a valid 10-digit mobile number.'
  }
  if (!isEditMode || values.password.length > 0) {
    const pw = values.password
    if (!pw) {
      errors.password = 'Initial password is required.'
    } else if (
      pw.length < 8 ||
      !/[a-z]/.test(pw) ||
      !/[A-Z]/.test(pw) ||
      !/[0-9]/.test(pw) ||
      !/[^A-Za-z0-9\s]/.test(pw)
    ) {
      errors.password =
        'Password needs 8+ chars with upper, lower, number, and special character.'
    }
  }
  if (values.allowedModules.length === 0) {
    errors.allowedModules = 'Select at least one ERP module for this user.'
  }
  return errors
}

export function UserFormModal({
  open,
  onOpenChange,
  roles,
  branchSuggestions,
  initialUser,
  onSubmitUser,
}: UserFormModalProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl">
        {open && (
          <UserFormBody
            key={initialUser?.id ?? 'new-user'}
            roles={roles}
            branchSuggestions={branchSuggestions}
            initialUser={initialUser}
            onClose={() => onOpenChange(false)}
            onSubmitUser={onSubmitUser}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}

function UserFormBody({
  roles,
  branchSuggestions,
  initialUser,
  onClose,
  onSubmitUser,
}: {
  roles: RoleRecord[]
  branchSuggestions: string[]
  initialUser?: ErpUserRecord | null
  onClose: () => void
  onSubmitUser: (
    values: ErpUserFormValues,
    existingId?: string,
  ) => void | Promise<void>
}) {
  const isEditMode = Boolean(initialUser)
  const [values, setValues] = useState<ErpUserFormValues>(() =>
    createInitialValues(roles, branchSuggestions, initialUser),
  )
  const [errors, setErrors] = useState<UserFormErrors>({})
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [showPassword, setShowPassword] = useState(false)
  const [isSaving, setIsSaving] = useState(false)

  const handleRoleChange = (nextRole: UserRole) => {
    setValues((prev) => ({
      ...prev,
      role: nextRole,
      allowedModules: getDefaultModulesForRole(nextRole, roles),
    }))
    setErrors((prev) => ({ ...prev, allowedModules: undefined }))
  }

  const toggleModule = (moduleId: string) => {
    setValues((prev) => {
      const exists = prev.allowedModules.includes(moduleId)
      const nextModules = exists
        ? prev.allowedModules.filter((id) => id !== moduleId)
        : [...prev.allowedModules, moduleId]
      return { ...prev, allowedModules: nextModules }
    })
    setErrors((prev) => ({ ...prev, allowedModules: undefined }))
  }

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSubmitError(null)
    const nextErrors = validateUserForm(values, isEditMode)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    setIsSaving(true)
    try {
      await onSubmitUser(
        {
          ...values,
          name: values.name.trim(),
          email: values.email.trim(),
          mobile: values.mobile.replace(/\D/g, ''),
        },
        initialUser?.id,
      )
      onClose()
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'Failed to save user to database.',
      )
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <>
      <DialogHeader>
        <div className="flex items-center gap-2">
          <span className="inline-flex size-8 items-center justify-center rounded-lg bg-[#175441]/10 text-[#175441]">
            <ShieldCheck className="size-4" aria-hidden="true" />
          </span>
          <div>
            <DialogTitle>
              {isEditMode
                ? `Edit User & Module Access (${initialUser?.id})`
                : 'Create ERP User & Assign Modules'}
            </DialogTitle>
            <DialogDescription>
              Select a role to apply its default module permissions or customize visible modules.
            </DialogDescription>
          </div>
        </div>
      </DialogHeader>

      <form onSubmit={(e) => void handleSubmit(e)} noValidate className="space-y-4">
        {submitError && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800"
          >
            <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
            <span>{submitError}</span>
          </div>
        )}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="usr-name">
              Full Name <span className="text-destructive">*</span>
            </Label>
            <Input
              id="usr-name"
              placeholder="e.g. Priya Nair"
              value={values.name}
              onChange={(e) => setValues((p) => ({ ...p, name: e.target.value }))}
              aria-invalid={Boolean(errors.name)}
              disabled={isSaving}
            />
            {errors.name && <FieldError message={errors.name} />}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="usr-email">
              Work Email <span className="text-destructive">*</span>
            </Label>
            <Input
              id="usr-email"
              type="email"
              placeholder="name@autopulse.in"
              value={values.email}
              onChange={(e) => setValues((p) => ({ ...p, email: e.target.value }))}
              aria-invalid={Boolean(errors.email)}
              disabled={isSaving}
            />
            {errors.email && <FieldError message={errors.email} />}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="usr-mobile">
              Mobile Number <span className="text-destructive">*</span>
            </Label>
            <Input
              id="usr-mobile"
              inputMode="numeric"
              maxLength={10}
              placeholder="10-digit mobile"
              value={values.mobile}
              onChange={(e) =>
                setValues((p) => ({
                  ...p,
                  mobile: e.target.value.replace(/\D/g, ''),
                }))
              }
              aria-invalid={Boolean(errors.mobile)}
              disabled={isSaving}
            />
            {errors.mobile && <FieldError message={errors.mobile} />}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="usr-role">Role</Label>
            <SelectField
              id="usr-role"
              value={values.role}
              onChange={(e) => handleRoleChange(e.target.value)}
              disabled={isSaving}
            >
              {roles.map((role) => (
                <option key={role.id} value={role.name}>
                  {role.name}
                </option>
              ))}
            </SelectField>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="usr-branch">Assigned Branch</Label>
            <Input
              id="usr-branch"
              list="usr-branch-list"
              placeholder="Enter branch or hub name"
              value={values.branch}
              onChange={(e) => setValues((p) => ({ ...p, branch: e.target.value }))}
              disabled={isSaving}
            />
            <datalist id="usr-branch-list">
              {branchSuggestions.map((branch) => (
                <option key={branch} value={branch} />
              ))}
            </datalist>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="usr-status">Account Status</Label>
            <SelectField
              id="usr-status"
              value={values.status}
              onChange={(e) =>
                setValues((p) => ({ ...p, status: e.target.value as UserStatus }))
              }
              disabled={isSaving}
            >
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </SelectField>
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="usr-password">
              {isEditMode
                ? 'Reset Password (leave blank to keep existing)'
                : 'Initial Password *'}
            </Label>
            <div className="relative flex items-center">
              <Input
                id="usr-password"
                type={showPassword ? 'text' : 'password'}
                placeholder={
                  isEditMode
                    ? 'Optional new strong password'
                    : 'Strong password (upper, lower, number, symbol)'
                }
                value={values.password}
                onChange={(e) =>
                  setValues((p) => ({ ...p, password: e.target.value }))
                }
                aria-invalid={Boolean(errors.password)}
                disabled={isSaving}
                className="pr-10"
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-1.5 size-8 text-muted-foreground"
              >
                {showPassword ? (
                  <EyeOff className="size-4" />
                ) : (
                  <Eye className="size-4" />
                )}
              </Button>
            </div>
            {errors.password && <FieldError message={errors.password} />}
          </div>
        </div>

        {/* Module Access Selector */}
        <div className="space-y-3 rounded-lg border border-border/80 bg-muted/25 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-semibold text-foreground">
                Visible Modules for User ({values.allowedModules.length}/
                {ERP_MODULE_OPTIONS.length})
              </p>
              <p className="text-xs text-muted-foreground">
                Auto-filled from selected role; click any module to customize.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  setValues((p) => ({
                    ...p,
                    allowedModules: getDefaultModulesForRole(p.role, roles),
                  }))
                }
                className="h-7 px-2.5 text-xs"
              >
                Role Default
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  setValues((p) => ({
                    ...p,
                    allowedModules: [...ALL_ERP_MODULE_IDS],
                  }))
                }
                className="h-7 px-2.5 text-xs"
              >
                Select All
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setValues((p) => ({ ...p, allowedModules: [] }))}
                className="h-7 px-2.5 text-xs text-muted-foreground"
              >
                Clear
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {ERP_MODULE_OPTIONS.map((mod) => {
              const checked = values.allowedModules.includes(mod.id)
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
          {errors.allowedModules && <FieldError message={errors.allowedModules} />}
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
              'Update User'
            ) : (
              'Create User'
            )}
          </Button>
        </DialogFooter>
      </form>
    </>
  )
}

function FieldError({ message }: { message: string }) {
  return (
    <p
      role="alert"
      className="flex items-center gap-1.5 text-xs font-medium text-destructive"
    >
      <AlertCircle className="size-3.5 shrink-0" aria-hidden="true" />
      <span>{message}</span>
    </p>
  )
}

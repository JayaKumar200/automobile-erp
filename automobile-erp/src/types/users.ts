export type DefaultUserRole =
  | 'Super Admin'
  | 'Inventory Manager'
  | 'Service Manager'
  | 'Accountant'

export type UserRole = DefaultUserRole | (string & {})

export type UserStatus = 'Active' | 'Inactive'

export interface ErpModuleOption {
  id: string
  label: string
  category: 'Core' | 'Workshop' | 'Inventory & Sales' | 'Finance & Admin'
}

export interface RoleFormValues {
  name: string
  description: string
  modules: string[]
}

export interface RoleRecord {
  id: string
  name: string
  description: string
  isDefault: boolean
  modules: string[]
  createdAt: string
}

export interface ErpUserFormValues {
  name: string
  email: string
  mobile: string
  role: UserRole
  branch: string
  status: UserStatus
  password: string
  allowedModules: string[]
}

export interface ErpUserRecord {
  id: string
  name: string
  email: string
  mobile: string
  role: UserRole
  branch: string
  status: UserStatus
  allowedModules: string[]
  createdAt: string
}

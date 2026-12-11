import { requestErpApi } from '@/lib/api-client'
import { withListQuery } from '@/lib/list-query'
import type { RoleFormValues, RoleRecord } from '@/types/users'

export async function fetchRolesApi(
  tokenOverride?: string,
  query?: string,
): Promise<RoleRecord[]> {
  const data = await requestErpApi<{ roles: RoleRecord[] }>(
    withListQuery('/api/roles', query),
    { method: 'GET' },
    tokenOverride,
    'Failed to load roles',
  )
  return data.roles
}

export async function createRoleApi(
  values: RoleFormValues,
  tokenOverride?: string,
): Promise<RoleRecord> {
  const data = await requestErpApi<{ role: RoleRecord }>(
    '/api/roles',
    {
      method: 'POST',
      body: JSON.stringify(values),
    },
    tokenOverride,
    'Failed to create role',
  )
  return data.role
}

export async function updateRoleApi(
  id: string,
  values: RoleFormValues,
  tokenOverride?: string,
): Promise<RoleRecord> {
  const data = await requestErpApi<{ role: RoleRecord }>(
    `/api/roles/${encodeURIComponent(id)}`,
    {
      method: 'PUT',
      body: JSON.stringify(values),
    },
    tokenOverride,
    'Failed to update role',
  )
  return data.role
}

export async function deleteRoleApi(
  id: string,
  tokenOverride?: string,
): Promise<void> {
  await requestErpApi<{ id: string }>(
    `/api/roles/${encodeURIComponent(id)}`,
    { method: 'DELETE' },
    tokenOverride,
    'Failed to delete role',
  )
}

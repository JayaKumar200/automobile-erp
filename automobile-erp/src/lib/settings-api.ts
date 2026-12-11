import { requestErpApi } from '@/lib/api-client'
import type { OfficeSettings } from '@/types/settings'

export async function fetchSettingsApi(
  tokenOverride?: string,
): Promise<OfficeSettings> {
  const data = await requestErpApi<{ settings: OfficeSettings }>(
    '/api/settings',
    { method: 'GET' },
    tokenOverride,
    'Failed to load office settings',
  )
  return data.settings
}

export async function updateSettingsApi(
  settings: OfficeSettings,
  tokenOverride?: string,
): Promise<OfficeSettings> {
  const data = await requestErpApi<{ settings: OfficeSettings }>(
    '/api/settings',
    {
      method: 'PUT',
      body: JSON.stringify(settings),
    },
    tokenOverride,
    'Failed to save office settings',
  )
  return data.settings
}

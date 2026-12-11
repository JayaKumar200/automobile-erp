import { useMemo, useState } from 'react'
import { CarFront, CheckCircle2, Plus, RotateCcw, Search } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { DataTablePagination } from '@/components/ui/data-table-pagination'
import { Input } from '@/components/ui/input'
import { SelectField } from '@/components/ui/select-field'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { AddVehicleModal } from '@/components/vehicles/AddVehicleModal'
import { VehicleDetailPanel } from '@/components/vehicles/VehicleDetailPanel'
import {
  createDefaultInspectionChecklist,
  createDefaultServiceStages,
  INITIAL_VEHICLES,
} from '@/data/vehicles-data'
import { useDebounce } from '@/hooks/use-debounce'
import {
  EMPTY_SERVER_LIST,
  useServerFilteredList,
} from '@/hooks/use-server-filtered-list'
import { formatShortDate } from '@/lib/date-utils'
import { buildListQuery } from '@/lib/list-query'
import { cn } from '@/lib/utils'
import type {
  FuelType,
  InsuranceStatus,
  VehicleFormValues,
  VehicleRecord,
} from '@/types/vehicles'

interface VehicleManagementPageProps {
  globalSearchQuery?: string
  onFilterVehicles: (query: string) => Promise<VehicleRecord[]>
  vehicles?: VehicleRecord[]
  canTrackService?: boolean
  onVehiclesChange?: React.Dispatch<React.SetStateAction<VehicleRecord[]>>
  onCreateVehicle?: (payload: Omit<VehicleRecord, 'id'>) => Promise<VehicleRecord>
  onUpdateVehicle?: (
    id: string,
    updates: Partial<VehicleRecord>,
  ) => Promise<VehicleRecord>
}

function getInsuranceVariant(status: InsuranceStatus) {
  switch (status) {
    case 'Valid':
      return 'success'
    case 'Expiring in 30d':
      return 'warning'
    case 'Expired':
      return 'destructive'
  }
}

export function VehicleManagementPage({
  globalSearchQuery = '',
  onFilterVehicles,
  vehicles: controlledVehicles,
  canTrackService = false,
  onVehiclesChange,
  onCreateVehicle,
  onUpdateVehicle,
}: VehicleManagementPageProps) {
  const [internalVehicles, setInternalVehicles] =
    useState<VehicleRecord[]>(INITIAL_VEHICLES)
  const vehicles = controlledVehicles ?? internalVehicles
  const setVehicles = onVehiclesChange ?? setInternalVehicles
  const [selectedVehicleId, setSelectedVehicleId] = useState<string>(
    vehicles[0]?.id ?? '',
  )

  const [searchInput, setSearchInput] = useState('')
  const [fuelFilter, setFuelFilter] = useState<'All' | FuelType>('All')
  const [insuranceFilter, setInsuranceFilter] = useState<'All' | InsuranceStatus>(
    'All',
  )
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)

  const [addModalOpen, setAddModalOpen] = useState(false)
  const [toast, setToast] = useState<string | null>(null)

  const debouncedSearch = useDebounce(searchInput, 300)
  const debouncedGlobal = useDebounce(globalSearchQuery, 300)
  const effectiveSearch = (debouncedSearch || debouncedGlobal).trim().toLowerCase()

  const filterQuery = buildListQuery({
    search: effectiveSearch,
    fuelType: fuelFilter,
    insuranceStatus: insuranceFilter,
  })
  const { items: filteredResults, error: filterError } =
    useServerFilteredList(vehicles, filterQuery, onFilterVehicles)
  const filteredVehicles = filteredResults ?? EMPTY_SERVER_LIST

  const totalPages = Math.max(1, Math.ceil(filteredVehicles.length / pageSize))
  const safePage = Math.min(currentPage, totalPages)

  const paginatedVehicles = useMemo(() => {
    const start = (safePage - 1) * pageSize
    return filteredVehicles.slice(start, start + pageSize)
  }, [filteredVehicles, safePage, pageSize])

  const selectedVehicle = useMemo(() => {
    return (
      vehicles.find((v) => v.id === selectedVehicleId) ??
      filteredVehicles[0] ??
      vehicles[0]
    )
  }, [vehicles, selectedVehicleId, filteredVehicles])

  const handleAddVehicle = async (values: VehicleFormValues) => {
    const badgeLabel =
      values.insuranceStatus === 'Valid'
        ? `Valid • ${values.insuranceExpiryLabel.replace(/^Exp\s*/i, '')}`
        : values.insuranceStatus === 'Expiring in 30d'
          ? 'Expiring • <30d'
          : 'Expired'

    const payload: Omit<VehicleRecord, 'id'> = {
      regNo: values.regNo,
      model: values.model,
      year: Number(values.year),
      fuelType: values.fuelType,
      transmission: values.transmission,
      engineSpec: values.engineSpec,
      ownerName: values.ownerName,
      ownerPhone: values.ownerPhone,
      ownerEmail: values.ownerEmail.trim().toLowerCase(),
      billingAddress: values.billingAddress.trim(),
      billingCity: values.billingCity.trim(),
      billingCountry: values.billingCountry.trim(),
      billingPincode: values.billingPincode.trim(),
      customerGstin: values.customerGstin.trim().toUpperCase(),
      vin: values.vin,
      engineNumber: values.engineNumber,
      odometerKm: Number(values.odometerKm),
      insuranceProvider: values.insuranceProvider,
      insuranceStatus: values.insuranceStatus,
      insuranceBadgeText: badgeLabel,
      insuranceExpiryLabel: values.insuranceExpiryLabel,
      rcVerified: values.rcVerified,
      nextServiceKm: Number(values.nextServiceKm),
      imageUrl: values.imageUrl || undefined,
      serviceStatus: 'Active',
      serviceStages: createDefaultServiceStages(1),
      inspectionChecklist: createDefaultInspectionChecklist(4),
      timeline: [
        {
          id: `tl-${Date.now()}`,
          jobCardNo: `JC-${new Date().getFullYear()}-${100 + vehicles.length + 1}`,
          title: 'Initial Vehicle Registration & Check-In',
          date: formatShortDate(),
          summary: `Registered at ${Number(values.odometerKm).toLocaleString('en-IN')} km • Engine ${values.engineNumber}`,
          state: 'active',
        },
      ],
    }

    if (onCreateVehicle) {
      const created = await onCreateVehicle(payload)
      setSelectedVehicleId(created.id)
      setCurrentPage(1)
      setToast(`Vehicle ${created.regNo} (${created.model}) saved to database.`)
      return
    }

    const newId = `VEH-${vehicles.length + 1}`
    const newRecord: VehicleRecord = { id: newId, ...payload }
    setVehicles((prev) => [newRecord, ...prev])
    setSelectedVehicleId(newId)
    setCurrentPage(1)
    setToast(`Vehicle ${newRecord.regNo} (${newRecord.model}) added to registry.`)
  }

  const handleToggleRcVerify = (vehicleId: string) => {
    const target = vehicles.find((v) => v.id === vehicleId)
    if (!target) return
    const nextVerified = !target.rcVerified
    if (onUpdateVehicle) {
      void onUpdateVehicle(vehicleId, { rcVerified: nextVerified })
    } else {
      setVehicles((prev) =>
        prev.map((v) =>
          v.id === vehicleId ? { ...v, rcVerified: nextVerified } : v,
        ),
      )
    }
    setToast('RC document verification status updated.')
  }

  const handleAdvanceServiceStage = (vehicleId: string) => {
    const target = vehicles.find((v) => v.id === vehicleId)
    if (!target) return
    const nextActiveIndex = target.serviceStages.findIndex((s) => !s.completed)
    if (nextActiveIndex === -1) return

    const updatedStages = target.serviceStages.map((stage, idx) => {
      if (idx <= nextActiveIndex) {
        return { ...stage, completed: true, active: false }
      }
      return { ...stage, active: idx === nextActiveIndex + 1 }
    })
    const allDone = updatedStages.every((s) => s.completed)
    const nextServiceStatus = allDone ? 'Ready' : 'In Service'

    if (onUpdateVehicle) {
      void onUpdateVehicle(vehicleId, {
        serviceStages: updatedStages,
        serviceStatus: nextServiceStatus,
      })
    } else {
      setVehicles((prev) =>
        prev.map((v) =>
          v.id === vehicleId
            ? {
                ...v,
                serviceStages: updatedStages,
                serviceStatus: nextServiceStatus,
              }
            : v,
        ),
      )
    }
  }

  const handleToggleInspectionItem = (vehicleId: string, checkpointId: string) => {
    const target = vehicles.find((v) => v.id === vehicleId)
    if (!target) return
    const updated = target.inspectionChecklist.map((item) => {
      if (item.id !== checkpointId) return item
      const nextStatus: 'Passed' | 'Attention' | 'Pending' =
        item.status === 'Passed'
          ? 'Attention'
          : item.status === 'Attention'
            ? 'Pending'
            : 'Passed'
      return { ...item, status: nextStatus }
    })

    if (onUpdateVehicle) {
      void onUpdateVehicle(vehicleId, { inspectionChecklist: updated })
    } else {
      setVehicles((prev) =>
        prev.map((v) =>
          v.id === vehicleId ? { ...v, inspectionChecklist: updated } : v,
        ),
      )
    }
  }

  const hasFilters =
    Boolean(searchInput) || fuelFilter !== 'All' || insuranceFilter !== 'All'

  return (
    <div className="flex flex-col gap-5">
      {filterError && (
        <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-800">
          {filterError}
        </div>
      )}
      {/* Header matching reference layout */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-foreground">
            Vehicle Registry &amp; Service History
          </h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Registration records, RC &amp; engine verification, and service tracking.
          </p>
        </div>

        <Button
          type="button"
          onClick={() => setAddModalOpen(true)}
          className="bg-[#175441] font-medium text-white hover:bg-[#114233]"
        >
          <Plus className="size-4" aria-hidden="true" />
          Add Vehicle
        </Button>
      </div>

      {toast && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-900"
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
            className="h-6 px-2 text-xs text-emerald-800"
          >
            Dismiss
          </Button>
        </div>
      )}

      {/* Two-Column Split Layout matching reference HTML */}
      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-12">
        {/* Left: Vehicle Listing Table */}
        <Card className="overflow-hidden border-border/80 shadow-xs xl:col-span-6">
          <div className="space-y-3 border-b border-border/80 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="relative flex-1 min-w-[200px]">
                <Search
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                />
                <Input
                  type="search"
                  value={searchInput}
                  onChange={(e) => {
                    setSearchInput(e.target.value)
                    setCurrentPage(1)
                  }}
                  placeholder="Search reg no, VIN, engine no, or owner..."
                  aria-label="Search vehicles"
                  className="h-9 pl-9 text-xs"
                />
              </div>
              <span className="text-xs font-semibold tabular-nums text-muted-foreground">
                {filteredVehicles.length} Vehicles
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="w-40">
                <SelectField
                  aria-label="Filter by fuel type"
                  value={fuelFilter}
                  onChange={(e) => {
                    setFuelFilter(e.target.value as 'All' | FuelType)
                    setCurrentPage(1)
                  }}
                  className="h-8 text-xs"
                >
                  <option value="All">All Fuel Types</option>
                  <option value="Diesel">Diesel</option>
                  <option value="Petrol">Petrol</option>
                  <option value="EV / Hybrid">EV / Hybrid</option>
                  <option value="CNG">CNG</option>
                </SelectField>
              </div>

              <div className="w-44">
                <SelectField
                  aria-label="Filter by insurance status"
                  value={insuranceFilter}
                  onChange={(e) => {
                    setInsuranceFilter(
                      e.target.value as 'All' | InsuranceStatus,
                    )
                    setCurrentPage(1)
                  }}
                  className="h-8 text-xs"
                >
                  <option value="All">Insurance: All</option>
                  <option value="Valid">Valid</option>
                  <option value="Expiring in 30d">Expiring in 30d</option>
                  <option value="Expired">Expired</option>
                </SelectField>
              </div>

              {hasFilters && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setSearchInput('')
                    setFuelFilter('All')
                    setInsuranceFilter('All')
                    setCurrentPage(1)
                  }}
                  className="h-8 gap-1 px-2 text-xs text-muted-foreground"
                >
                  <RotateCcw className="size-3" />
                  Reset
                </Button>
              )}
            </div>
          </div>

          <CardContent className="p-0">
            <Table>
              <TableHeader className="bg-muted/40">
                <TableRow>
                  <TableHead>Registration &amp; Model</TableHead>
                  <TableHead>Odometer</TableHead>
                  <TableHead>Insurance</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paginatedVehicles.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={3}
                      className="py-10 text-center text-sm text-muted-foreground"
                    >
                      No vehicles match the selected filters.
                    </TableCell>
                  </TableRow>
                ) : (
                  paginatedVehicles.map((v) => {
                    const isSelected = selectedVehicle?.id === v.id
                    return (
                      <TableRow
                        key={v.id}
                        onClick={() => setSelectedVehicleId(v.id)}
                        className={cn(
                          'cursor-pointer transition-colors',
                          isSelected && 'bg-[#175441]/10 hover:bg-[#175441]/12',
                        )}
                      >
                        <TableCell>
                          <p
                            className={cn(
                              'font-mono text-xs font-bold',
                              isSelected ? 'text-[#175441]' : 'text-foreground',
                            )}
                          >
                            {v.regNo}
                          </p>
                          <p className="text-sm font-semibold text-foreground">
                            {v.model} &bull; {v.year}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {v.ownerName}
                          </p>
                        </TableCell>
                        <TableCell className="whitespace-nowrap font-mono text-xs font-medium tabular-nums text-foreground">
                          {v.odometerKm.toLocaleString('en-IN')} km
                        </TableCell>
                        <TableCell className="whitespace-nowrap">
                          <Badge variant={getInsuranceVariant(v.insuranceStatus)}>
                            {v.insuranceBadgeText}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    )
                  })
                )}
              </TableBody>
            </Table>

            {filteredVehicles.length > 10 && (
              <div className="px-4 pb-4">
                <DataTablePagination
                  currentPage={safePage}
                  totalPages={totalPages}
                  totalItems={filteredVehicles.length}
                  pageSize={pageSize}
                  onPageChange={setCurrentPage}
                  onPageSizeChange={(size) => {
                    setPageSize(size)
                    setCurrentPage(1)
                  }}
                  itemLabel="vehicles"
                />
              </div>
            )}
          </CardContent>
        </Card>

        {/* Right: Vehicle Details, RC Verification, Engine No & Progress Tracking */}
        <div className="xl:col-span-6">
          {selectedVehicle ? (
            <VehicleDetailPanel
              vehicle={selectedVehicle}
              canTrackService={canTrackService}
              onToggleRcVerify={handleToggleRcVerify}
              onAdvanceServiceStage={handleAdvanceServiceStage}
              onToggleInspectionItem={handleToggleInspectionItem}
            />
          ) : (
            <Card className="border-border/80 shadow-xs">
              <CardContent className="flex flex-col items-center justify-center gap-2 py-14 text-center">
                <span className="inline-flex size-11 items-center justify-center rounded-full bg-[#175441]/10 text-[#175441]">
                  <CarFront className="size-5" aria-hidden="true" />
                </span>
                <p className="text-sm font-semibold text-foreground">
                  No vehicle selected
                </p>
                <p className="max-w-xs text-xs text-muted-foreground">
                  Click Add Vehicle to register a vehicle and view RC verification,
                  engine number, and service tracking.
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      <AddVehicleModal
        open={addModalOpen}
        onOpenChange={setAddModalOpen}
        onAddVehicle={handleAddVehicle}
      />
    </div>
  )
}

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { download, get, messageOf, patch, post, toQuery } from './client'
import type {
  BoardRow,
  Change,
  Correction,
  Employee,
  Entry,
  EntryFilters,
  Page,
  Report,
  ReportFilters,
  Shift,
  ShiftInput,
  Summary,
} from './types'

/** Keys of everything that changes when somebody clocks in, takes a break or clocks out. */
export const LIVE_KEYS = ['summary', 'board', 'entries', 'report'] as const

export const PAGE_SIZE = 15

export const useSummary = () =>
  useQuery({ queryKey: ['summary'], queryFn: () => get<Summary>('/reports/dashboard') })

export const useBoard = () =>
  useQuery({ queryKey: ['board'], queryFn: () => get<BoardRow[]>('/reports/board') })

export const useEmployees = () =>
  useQuery({ queryKey: ['employees'], queryFn: () => get<Employee[]>('/employees') })

export const useEntries = (filters: Partial<EntryFilters>, limit = PAGE_SIZE) =>
  useQuery({
    queryKey: ['entries', filters, limit],
    queryFn: () =>
      get<Page<Entry>>(
        `/time-entries${toQuery({
          employee_id: filters.employee ?? '',
          from: filters.from ?? '',
          to: filters.to ?? '',
          status: filters.status ?? '',
          page: filters.page ?? 1,
          limit,
        })}`,
      ),
    placeholderData: keepPreviousData,
  })

export const useChanges = (entryId: string) =>
  useQuery({
    queryKey: ['changes', entryId],
    queryFn: () => get<Change[]>(`/time-entries/${entryId}/changes`),
  })

export const useShifts = (week: string) =>
  useQuery({
    queryKey: ['shifts', week],
    queryFn: async () => (await get<{ items: Shift[] }>(`/shifts${toQuery({ week })}`)).items,
  })

const reportQuery = ({ from, to, group, employee }: ReportFilters) =>
  toQuery({ from, to, group, employee_id: employee })

export const useReport = (filters: ReportFilters) =>
  useQuery({
    queryKey: ['report', filters],
    queryFn: () => get<Report>(`/reports/summary${reportQuery(filters)}`),
    placeholderData: keepPreviousData,
  })

export const useExportReport = () =>
  useMutation({
    mutationFn: (filters: ReportFilters) =>
      download(
        `/reports/export${reportQuery(filters)}`,
        `hours_${filters.group}_${filters.from}_${filters.to}.csv`,
      ),
    onSuccess: () => toast.success('Report saved as CSV'),
    onError: (error) => toast.error(messageOf(error)),
  })

/** A change that shows a toast, and then loads the visible data again. */
function useChange<Input, Output>(
  run: (input: Input) => Promise<Output>,
  success: (result: Output) => string,
) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: run,
    onSuccess: async (result) => {
      toast.success(success(result))
      await client.invalidateQueries()
    },
    onError: (error) => toast.error(messageOf(error)),
  })
}

export const useApproveEntry = () =>
  useChange(
    (id: string) => patch<Entry>(`/time-entries/${id}/approve`),
    (entry) => `Approved the hours of ${entry.employee_name}`,
  )

export const useCorrectEntry = (id: string) =>
  useChange(
    (input: Correction) => patch<Entry>(`/time-entries/${id}`, input),
    (entry) => `Corrected the times of ${entry.employee_name}`,
  )

export const useSaveShift = (id?: string) =>
  useChange(
    (input: ShiftInput) =>
      id ? patch<Shift>(`/shifts/${id}`, input) : post<Shift>('/shifts', input),
    (shift) => `${id ? 'Saved' : 'Planned'} the shift of ${shift.employee.name}`,
  )

export const useCancelShift = (id: string) =>
  useChange(
    (cancelled: boolean) => patch<Shift>(`/shifts/${id}`, { cancelled }),
    (shift) => (shift.cancelled_at ? 'Shift cancelled' : 'Shift restored'),
  )

export const useSaveTarget = (id: string) =>
  useChange(
    (hours: number) => patch<Employee>(`/employees/${id}`, { weekly_target_hours: hours }),
    (employee) => `Saved the weekly target of ${employee.name}`,
  )

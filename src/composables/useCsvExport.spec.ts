import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useCsvExport } from './useCsvExport'
import { useNotificationsStore } from '@/stores/notifications'
import { buildExportSignature, claimExport } from '@/logic/exportGuard'

const create = vi.hoisted(() => vi.fn())
vi.mock('@/services', () => ({ exporter: { create } }))

const filters = [{ type: 'collection', q: ['user-collection'] }]

describe('useCsvExport', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    create.mockReset()
    vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.spyOn(useNotificationsStore(), 'addNotification')
  })

  it('tells the user about the export only once the server has accepted it', async () => {
    let accept = () => {}
    create.mockReturnValueOnce(new Promise<void>(resolve => (accept = resolve)))
    const { requestCsvExport, exportErrorKind } = useCsvExport()
    const request = requestCsvExport('d'.repeat(1200), filters)

    expect(create).toHaveBeenCalledWith(
      { description: 'd'.repeat(1000) },
      { query: { group_by: 'articles', filters, format: 'csv' } }
    )
    expect(useNotificationsStore().addNotification).not.toHaveBeenCalled()

    accept()
    await request
    expect(useNotificationsStore().addNotification).toHaveBeenCalledOnce()
    expect(exportErrorKind.value).toBeNull()
  })

  it.each([
    [409, 'inProgress'],
    [429, 'busy'],
    [503, 'busy'],
    [500, 'generic'],
    [undefined, 'generic']
  ])('reports error %s as "%s" instead of a success', async (code, kind) => {
    create.mockRejectedValueOnce(Object.assign(new Error('failed'), { code }))
    const { requestCsvExport, exportErrorKind, dismissExportError } = useCsvExport()
    await requestCsvExport('My collection', filters)

    expect(exportErrorKind.value).toBe(kind)
    expect(useNotificationsStore().addNotification).not.toHaveBeenCalled()

    dismissExportError()
    expect(exportErrorKind.value).toBeNull()
  })

  it('ignores an export that has just been started', async () => {
    const params = { query: { group_by: 'articles', filters, format: 'csv' } }
    claimExport(buildExportSignature({ description: 'Started before' }, params))
    await useCsvExport().requestCsvExport('Started before', filters)

    expect(create).not.toHaveBeenCalled()
    expect(useNotificationsStore().addNotification).not.toHaveBeenCalled()
  })

  it('does not announce an export that the service has skipped as a duplicate', async () => {
    create.mockResolvedValueOnce({ skipped: true, reason: 'duplicate-export' })
    const { requestCsvExport, exportErrorKind } = useCsvExport()
    await requestCsvExport('Started at the same time', filters)

    expect(create).toHaveBeenCalledOnce()
    expect(useNotificationsStore().addNotification).not.toHaveBeenCalled()
    expect(exportErrorKind.value).toBeNull()
  })
})

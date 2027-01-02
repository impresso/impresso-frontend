import { ref } from 'vue'
import { exporter as exporterService } from '@/services'
import { useNotificationsStore } from '@/stores/notifications'
import { buildExportSignature, isDuplicateExport } from '@/logic/exportGuard'

export type ExportErrorKind = 'inProgress' | 'busy' | 'generic'

const MaxDescriptionLength = 1000

/** 409: an export is already running. 429 / 503: rate limited or busy. */
function getExportErrorKind(error: unknown): ExportErrorKind {
  const code = (error as { code?: number } | null)?.code
  if (code === 409) return 'inProgress'
  if (code === 429 || code === 503) return 'busy'
  return 'generic'
}

/**
 * Starts a background job that exports content items as CSV, and tells the
 * user once the server has accepted it. `exportErrorKind` is set when the
 * export could not be started: show it with `ExportErrorModal`.
 */
export function useCsvExport() {
  const notificationsStore = useNotificationsStore()
  const exportErrorKind = ref<ExportErrorKind | null>(null)

  async function requestCsvExport(description: string, filters: unknown[]) {
    const payload = { description: description.slice(0, MaxDescriptionLength) }
    const params = { query: { group_by: 'articles', filters, format: 'csv' } }
    // The service hook is the authority that blocks the real create; this
    // only skips a second toast if we already claimed the same export.
    if (isDuplicateExport(buildExportSignature(payload, params))) return

    exportErrorKind.value = null
    try {
      const result = await exporterService.create(payload, params)
      // An identical export claimed in the meantime: that one reports its own outcome.
      if ((result as { skipped?: boolean } | undefined)?.skipped) return
      notificationsStore.addNotification({
        type: 'success',
        title: 'Export is being prepared',
        message: 'You can track its progress in Tasks.'
      })
    } catch (error) {
      console.error('[useCsvExport] CSV export failed:', error)
      exportErrorKind.value = getExportErrorKind(error)
    }
  }

  function dismissExportError() {
    exportErrorKind.value = null
  }

  return { exportErrorKind, requestCsvExport, dismissExportError }
}

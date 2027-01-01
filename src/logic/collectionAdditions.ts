import type Job from '@/models/Job'
import type { Notification } from '@/stores/notifications'

const format = (n: number) => n.toLocaleString('en-US')
const count = (n: number) => `${format(n)} ${n === 1 ? 'item' : 'items'}`

const getAddedMessage = (added: number | undefined, total: number) => {
  if (added === undefined) return 'The items were added to your collection.'
  if (total === 0) return 'No items were added. Your search has no results.'
  if (added === 0) return 'All items were already in your collection.'
  const existing = total - added
  const addedText = `${count(added)} added to your collection.`
  if (existing <= 0) return addedText
  return `${addedText} ${count(existing)} ${existing === 1 ? 'was' : 'were'} already in it.`
}

/**
 * What to tell the user about adding search results to a collection:
 * that it is running, how many new items were added, or why it failed.
 */
export const getAdditionNotification = (job: Job): Notification & { duration?: number } => {
  const title = String(job.extra.collection?.name ?? '')
  if (job.isDone()) {
    const message = getAddedMessage(job.extra.added, job.extra.total)
    return { title, message, type: 'success', duration: 10000 }
  }
  if (job.isTerminal()) {
    const message = job.extra.message || 'The items could not be added. Please try again.'
    // an explanation needs time to read
    return { title, message, type: 'error', duration: 20000 }
  }
  return { title, message: 'Adding items to your collection…', type: 'info' }
}

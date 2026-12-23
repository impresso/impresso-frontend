import { onBeforeUnmount, toValue, watch, type MaybeRefOrGetter } from 'vue'
import type { ContentItem } from '@/models/generated/canonical/contentItem'
import { getZoteroMetaTags } from '@/logic/citation'
import { buildCitationData } from '@/logic/citationData'

const MetaTagAttribute = 'data-impresso-citation'

const removeCitationMetaTags = () => {
  document.head.querySelectorAll(`meta[${MetaTagAttribute}]`).forEach(el => el.remove())
}

/** The Zotero Connector re-runs its detection when a single-page app fires this event. */
const notifyZotero = () => {
  document.dispatchEvent(new Event('ZoteroItemUpdated', { bubbles: true, cancelable: true }))
}

/**
 * Exposes citation metadata of the content item in the page `<head>`, so that
 * the "Save to Zotero" browser button saves it as a newspaper article or radio broadcast.
 */
export function useCitationMetaTags(contentItem: MaybeRefOrGetter<ContentItem | null | undefined>) {
  // Guards against an older, slower request overwriting the tags of a newer item.
  let requestId = 0

  const update = async (item: ContentItem | null | undefined) => {
    const currentRequestId = ++requestId
    if (!item) {
      removeCitationMetaTags()
      notifyZotero()
      return
    }
    const tags = getZoteroMetaTags(await buildCitationData(item))
    if (currentRequestId !== requestId) return

    removeCitationMetaTags()
    Object.entries(tags).forEach(([name, content]) => {
      const el = document.createElement('meta')
      el.setAttribute('name', name)
      el.setAttribute('content', content)
      el.setAttribute(MetaTagAttribute, '')
      document.head.appendChild(el)
    })
    notifyZotero()
  }

  watch(
    () => toValue(contentItem)?.id,
    () => update(toValue(contentItem)),
    { immediate: true }
  )

  onBeforeUnmount(() => {
    requestId++
    removeCitationMetaTags()
    notifyZotero()
  })
}

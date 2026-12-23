import type { ContentItem } from '@/models/generated/canonical/contentItem'
import {
  dataProviders as dataProvidersService,
  mediaSources as mediaSourceService
} from '@/services'
import { getAudioContentItemPermalink, getContentItemPermalink } from '@/logic/ids'
import { isBroadcast, parseCitationDate, type CitationData } from '@/logic/citation'

const getMediaName = async (mediaId: string): Promise<string> => {
  if (!mediaId) return ''
  try {
    const media = await mediaSourceService.get(mediaId)
    return media?.name ?? mediaId
  } catch (error) {
    console.warn('[citationData] Failed to load media source:', mediaId, error)
    return mediaId
  }
}

/**
 * Collects everything needed to cite a content item, resolving the media source
 * (newspaper or radio programme) and partner names.
 */
export const buildCitationData = async (contentItem: ContentItem): Promise<CitationData> => {
  const partnerId = contentItem.meta?.partnerId ?? ''
  return {
    id: contentItem.id,
    title: contentItem.text?.title,
    mediaName: await getMediaName(contentItem.meta?.mediaId ?? ''),
    partnerName:
      dataProvidersService.getDataProviderNameById(partnerId) ?? (partnerId || undefined),
    date: parseCitationDate(contentItem.meta?.date),
    pages: (contentItem.facsimile?.pages ?? [])
      .map(page => page.number)
      .filter((n): n is number => typeof n === 'number'),
    url:
      contentItem.meta?.sourceMedium === 'audio'
        ? getAudioContentItemPermalink(contentItem.id)
        : getContentItemPermalink(contentItem.id),
    isBroadcast: isBroadcast(contentItem),
    accessDate: new Date(),
    language: contentItem.text?.langCode
  }
}

<template>
  <div class="ContentItemCitation d-flex flex-column align-items-end gap-2" v-if="contentItem">
    <div v-if="citation === undefined" class="align-self-stretch">...</div>
    <pre v-else-if="format === 'bibtex'" class="ContentItemCitation__bibtex mb-0">{{
      citation
    }}</pre>
    <div v-else v-html="citation" class="ContentItemCitation__html"></div>
    <button
      v-if="showCopyButton"
      type="button"
      class="btn btn-sm btn-outline-secondary"
      :disabled="citation === undefined"
      @click="copyToClipboard"
      :title="copied ? $t('copied') : $t('copyToClipboard')"
    >
      <span v-if="copied">{{ $t('copied') }}</span>
      <span v-else>{{ $t('copyToClipboard') }}</span>
    </button>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { ContentItem as ContentItemType } from '@/models/generated/canonical/contentItem'
import { mediaSources as mediaSourceService } from '@/services'
import { getDataProviderLabel } from '@/services/local/dataProviders'
import { formatCitationBibtex, formatCitationHtml, getCitationData } from '@/logic/citation'
import { getContentItemPermalink } from '@/logic/ids'

export interface ContentItemCitationProps {
  contentItem?: ContentItemType
  showCopyButton?: boolean
  format?: 'html' | 'bibtex'
  /** Add today as the date of access. Not for captions, which stay the same for years. */
  showAccessDate?: boolean
}

const props = withDefaults(defineProps<ContentItemCitationProps>(), {
  showCopyButton: false,
  format: 'html',
  showAccessDate: false
})
const emit = defineEmits<{
  (e: 'citationGenerated', citation: string): void
}>()

/** Name of the media source, undefined while it is loading. */
const mediaName = ref<string>()
const copied = ref<boolean>(false)

watch(
  () => props.contentItem?.meta?.mediaId,
  async (mediaId, _, onCleanup) => {
    let isOutdated = false
    onCleanup(() => (isOutdated = true))
    mediaName.value = mediaId ? undefined : ''
    if (!mediaId) return

    let name: string | undefined
    try {
      name = (await mediaSourceService.get(mediaId))?.name
    } catch (error) {
      console.warn('Failed to load the media source of a citation:', error)
    }
    if (!isOutdated) mediaName.value = name ?? props.contentItem?.meta?.mediaTitle ?? mediaId
  },
  { immediate: true }
)

/** The citation in the chosen format, undefined while the media source is loading. */
const citation = computed(() => {
  if (!props.contentItem || mediaName.value === undefined) return undefined

  const partnerId = props.contentItem.meta?.partnerId
  const data = {
    ...getCitationData(props.contentItem, {
      mediaName: mediaName.value,
      providerName: partnerId ? getDataProviderLabel({ id: partnerId }) : '',
      url: getContentItemPermalink(props.contentItem.id)
    }),
    accessedOn: props.showAccessDate ? new Date() : undefined
  }
  return props.format === 'bibtex' ? formatCitationBibtex(data) : formatCitationHtml(data)
})

watch(
  citation,
  value => {
    if (value !== undefined) emit('citationGenerated', value)
  },
  { immediate: true }
)

const copyToClipboard = async () => {
  if (citation.value === undefined) return
  const plainText =
    props.format === 'bibtex'
      ? citation.value
      : (new DOMParser().parseFromString(citation.value, 'text/html').body.textContent ?? '')

  try {
    await navigator.clipboard.writeText(plainText)
    copied.value = true
    setTimeout(() => {
      copied.value = false
    }, 2000)
  } catch (error) {
    console.warn('Failed to copy to clipboard:', error)
  }
}
</script>

<style>
.ContentItemCitation__html,
.ContentItemCitation__bibtex {
  align-self: stretch;
  overflow-wrap: anywhere;
}
.ContentItemCitation__bibtex {
  font-size: inherit;
  white-space: pre-wrap;
}
</style>

<i18n lang="json">
{
  "en": {
    "copyToClipboard": "Copy ...",
    "copied": "Copied! "
  }
}
</i18n>

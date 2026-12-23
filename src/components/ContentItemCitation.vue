<template>
  <div class="ContentItemCitation d-flex align-items-end gap-2" v-if="citation.length">
    <pre
      v-if="props.format === 'bibtex'"
      class="ContentItemCitation__bibtex flex-grow-1 mb-0"
    ><code>{{ citation }}</code></pre>
    <div v-else v-html="citation" class="flex-grow-1"></div>
    <button
      v-if="showCopyButton"
      type="button"
      class="btn btn-sm btn-outline-secondary"
      @click="copyToClipboard"
      :title="copied ? $t('copied') : $t('copyToClipboard')"
    >
      <span v-if="copied">{{ $t('copied') }}</span>
      <span v-else>{{ $t('copyToClipboard') }}</span>
    </button>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import type { ContentItem as ContentItemType } from '@/models/generated/canonical/contentItem'
import { formatCitationBibtex, formatCitationHtml } from '@/logic/citation'
import { buildCitationData } from '@/logic/citationData'

export interface ContentItemCitationProps {
  contentItem?: ContentItemType
  showCopyButton?: boolean
  format?: 'html' | 'bibtex'
}

const props = withDefaults(defineProps<ContentItemCitationProps>(), {
  showCopyButton: false,
  format: 'html'
})
const emit = defineEmits<{
  (e: 'citationGenerated', citation: string): void
}>()

/** HTML for the 'html' format, plain text for 'bibtex' */
const citation = ref<string>('...')
const copied = ref<boolean>(false)

const toPlainText = (value: string): string =>
  props.format === 'bibtex'
    ? value
    : (new DOMParser().parseFromString(value, 'text/html').body.textContent ?? '')

const copyToClipboard = async () => {
  try {
    await navigator.clipboard.writeText(toPlainText(citation.value))
    copied.value = true
    setTimeout(() => {
      copied.value = false
    }, 2000)
  } catch (error) {
    console.warn('Failed to copy to clipboard:', error)
  }
}

const generateCitation = async () => {
  const contentItem = props.contentItem
  if (!contentItem) {
    citation.value = ''
    return
  }
  const data = await buildCitationData(contentItem)
  citation.value = props.format === 'bibtex' ? formatCitationBibtex(data) : formatCitationHtml(data)
  emit('citationGenerated', citation.value)
}

// Only re-run the logic when the ID changes, or text.title changes.
watch(() => [props.contentItem?.id, props.contentItem?.text?.title], generateCitation)

onMounted(generateCitation)
</script>

<style>
.ContentItemCitation__bibtex {
  white-space: pre-wrap;
  word-break: break-word;
  font-size: inherit;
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

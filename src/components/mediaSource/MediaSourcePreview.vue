<template>
  <div class="MediaSourcePreview rounded border border-dark">
    <blockquote
      class="MediaSourcePreview__metadata rounded text-dark p-2 m-0 d-flex align-items-center flex-wrap"
    >
      <DataProviderLabel
        v-if="dataProviderId"
        :item="{ id: dataProviderId }"
        class="small w-100"
        :withDash="false"
      />
      <RouterLink
        :to="mediaSourceRoute"
        class="MediaSourcePreview__title small font-weight-medium"
        @click="emit('more')"
        >{{ title }}</RouterLink
      >
      {{ ' ' }}
      <span v-for="{ label, value } in labelsAndValues" :key="label" class="small">
        &middot; <strong>{{ $t(`metadata.${label}`) }}:</strong> {{ value }} </span
      >{{ ' ' }}
    </blockquote>
    <div class="d-flex justify-content-center w-100 border-top border-tertiary">
      <RouterLink
        class="btn btn-sm btn-outline-primary m-2"
        :to="mediaSourceRoute"
        @click="emit('more')"
      >
        {{ $t('actions.openMediaSourcePage') }}
      </RouterLink>
    </div>
  </div>
</template>
<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { Topic, MediaSource } from '@/models/generated/canonical'
import { mediaSources as mediaSourceService } from '@/services'
import { CategorizedProperties, getMappedProperties, getNestedProperty } from './utils'
import DataProviderLabel from '../modules/lists/DataProviderLabel.vue'
import { Routes } from '@/router/routes'

export interface ItemPreviewProps {
  item: MediaSource | Topic
  itemType: string
}

const emit = defineEmits<{
  (e: 'more'): void
}>()

const props = defineProps<ItemPreviewProps>()

const mediaSourceRoute = computed(() => ({
  name: Routes.mediaSource.children.metadata.name,
  params: { media_source_id: props.item.id }
}))

const loadedMediaSource = ref<MediaSource>()
const isLoading = ref(false)
const error = ref(false)

const mappedMetadataProperties = computed(() => {
  if (!loadedMediaSource.value) {
    return {} as CategorizedProperties
  }
  return getMappedProperties(loadedMediaSource.value.properties)
})

const title = computed(() => {
  if (!loadedMediaSource.value) {
    return (props.item as MediaSource).name ?? '...'
  }
  if (!Array.isArray(loadedMediaSource.value?.properties)) {
    return loadedMediaSource.value.name
  }
  let startYear: number | string | undefined
  let endYear: number | string | undefined

  if (loadedMediaSource.value.publishedPeriodYears) {
    const [start, end] = loadedMediaSource.value.publishedPeriodYears
    startYear = start
    endYear = end
  }
  if (!startYear) {
    startYear = loadedMediaSource.value.properties
      .find(prop => prop.id === 'firstPubYear')
      ?.value?.trim()
  }
  if (!endYear) {
    endYear = loadedMediaSource.value.properties
      .find(prop => prop.id === 'lastPubYear')
      ?.value?.trim()
  }

  return (
    loadedMediaSource.value.name +
    (startYear ? ` (${startYear}` : '') +
    (endYear ? ` - ${endYear})` : startYear ? ')' : '')
  )
})

const labelsAndValues = computed<{ label: string; value: string }[]>(() => {
  if (!loadedMediaSource.value) {
    return []
  }

  const paths = [
    'identity.title',
    'identity.longTitle',
    'identity.subtitle',
    'identity.description',
    'production.founder',
    'production.publisher'
  ]
  // Build a compact preview by reading values from configured metadata paths.
  const values: { label: string; value: string }[] = paths
    .map(path => {
      const pathValue = getNestedProperty(mappedMetadataProperties.value, path)
      if (!pathValue) {
        return null
      }
      const values = Array.isArray(pathValue) ? pathValue : [String(pathValue)]
      return {
        label: path,
        value: values.map((v: string) => v.trim()).join(', ')
      }
    })
    .filter(d => d && d.value.length > 0)
  return values
})

const dataProviderId = computed(() => {
  if (!loadedMediaSource.value) {
    return null
  }
  const dataProviderPath = 'identity.partnerUid'
  const dataProviderValue = getNestedProperty(mappedMetadataProperties.value, dataProviderPath)
  if (Array.isArray(dataProviderValue)) {
    return dataProviderValue[0]
  }
  return dataProviderValue
})

async function fetchMediaSource() {
  isLoading.value = true
  error.value = false
  try {
    const response = await mediaSourceService.get(props.item.id)
    loadedMediaSource.value = response
  } catch (err) {
    console.error('Error fetching media source:', err)
    error.value = true
  } finally {
    isLoading.value = false
  }
}

watch(() => props.item.id, fetchMediaSource, { immediate: true })
</script>
<i18n lang="json">
{
  "en": {
    "metadata": {
      "identity": {
        "title": "Title",
        "longTitle": "Long Title",
        "subtitle": "Subtitle",
        "description": ""
      },
      "production": {
        "founder": "Founder",
        "publisher": "Publisher"
      }
    }
  }
}
</i18n>
<style>
.MediaSourcePreview {
  box-shadow: 0 0 5px rgba(0, 0, 0, 0.1);
  border-color: var(--impresso-color-black);
}
.MediaSourcePreview__metadata {
  max-height: 100px;
  overflow-y: auto;
  background-color: var(--impresso-color-light-grey);
}
</style>

<template>
  <div class="ContentItem d-flex gap-3" @click="emit('click', contentItem)">
    <div v-if="shouldShowIIIFThumbnail" class="thumbnail">
      <IIIFFragment
        :iiif="thumbnailIiif"
        size="250,"
        :scale="1"
        fit-to-regions
        :regions="regions"
      />
    </div>
    <div class="flex-grow-1">
      <ContentItemCommon
        v-if="props.contentItem"
        :contentItem="props.contentItem"
        :enableAddToCollection="props.enableAddToCollection"
        :enableShare="props.enableShare"
        :showCollections="props.showCollections"
        :showDate="props.showDate"
        :showId="props.showId"
        :showIcon="props.showIcon"
        :showLink="props.showLink"
        :showTitle="props.showTitle"
        :showMeta="props.showMeta"
        :showSnippet="props.showSnippet"
        :showMatches="props.showMatches"
        :showMediaSource="props.showMediaSource"
        :showOcrQuality="props.showOcrQuality"
        :showProvider="props.showProvider"
        :showType="props.showType"
        :showTopics="props.showTopics"
        :compactTopics="props.compactTopics"
        :showSpecs="props.showSpecs"
        :showContentItemAccess="props.showContentItemAccess"
        :showSemanticEnrichments="props.showSemanticEnrichments"
        :showSimilarityScore="props.showSimilarityScore"
        :contentItemTopicClasses="props.contentItemTopicClasses"
        @update:content-item="item => emit('update:contentItem', item)"
      ></ContentItemCommon>

      <slot name="actions"></slot>
    </div>
  </div>
</template>

<script setup lang="ts">
import IIIFFragment from '@/components/IIIFFragment.vue'
import type { ContentItem } from '@/models/generated/canonical/contentItem'
import { computed } from 'vue'
import ContentItemCommon, {
  ContentItemCommonProps
} from '@/components/contentItem/ContentItemCommon.vue'

export interface ContentItemProps extends ContentItemCommonProps {
  showIIIFThumbnail?: boolean
  enableShare?: boolean
  contentItemTopicClasses?: string
}

const props = withDefaults(defineProps<ContentItemProps>(), {
  showTitle: true,
  showType: true
})
const emit = defineEmits<{
  click: [item: ContentItem]
  'update:contentItem': [item: ContentItem]
}>()

const isThumbnailAvailable = computed(() => {
  return (
    props.contentItem?.facsimile?.pages?.length > 0 &&
    props.contentItem?.facsimile?.pages?.[0]?.iiif
  )
})

const shouldShowIIIFThumbnail = computed(() => {
  return props.showIIIFThumbnail && isThumbnailAvailable.value
})
const thumbnailIiif = computed(() => {
  return props.contentItem?.facsimile?.pages?.[0]?.iiif.manifestUrl
})

const regions = computed(() => {
  const firstPage = props.contentItem.facsimile?.pages?.[0]
  const regionCoordinates = firstPage?.regionCoordinates ?? []

  return regionCoordinates.map((coords, index) => ({
    id: `${firstPage?.id ?? 'page-0'}-${index}`,
    coords: {
      x: coords[0],
      y: coords[1],
      w: coords[2],
      h: coords[3]
    }
  }))
})
</script>
<style>
.ContentItem .thumbnail {
  width: 250px;
  min-width: 250px;
  flex: 0 0 250px;
  max-height: 300px;
  overflow: hidden;
  position: relative;
}

.ContentItem .thumbnail .IIIFFragment__region {
  background-color: transparent;
}

/* Narrow screens: the facsimile above the text, not next to it. */
@media (max-width: 991.98px) {
  .ContentItem:has(> .thumbnail) {
    flex-direction: column;
  }

  .ContentItem .thumbnail {
    flex-basis: auto;
    min-width: 0;
    max-width: 100%;
    max-height: 200px;
  }
}
</style>

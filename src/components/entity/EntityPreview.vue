<template>
  <div class="ItemPreview">
    <WikidataBlock
      v-if="loadedEntity?.wikidataId"
      :in-entity-panel="inEntityPanel"
      :item="loadedEntity"
      class="rounded bg-light border p-2"
    >
      <router-link
        v-if="!inEntityPanel && loadedEntity.id"
        :to="{
          name: 'entity',
          params: {
            entity_id: item.id
          }
        }"
        @click="emit('more')"
      >
        {{ $t('actions.more') }}
      </router-link>
    </WikidataBlock>
  </div>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import { entities as entitiesService } from '@/services'
import WikidataBlock from '@/components/modules/WikidataBlock.vue'

export interface EntityPreviewItem {
  id: string
}

export interface EntityPreviewProps {
  item: EntityPreviewItem
  inEntityPanel?: boolean
}

const props = defineProps<EntityPreviewProps>()

const emit = defineEmits<{
  (e: 'more'): void
}>()

const loadedEntity = ref<Record<string, unknown> | null>(null)

watch(
  () => props.item?.id,
  async (id, _, onCleanup) => {
    loadedEntity.value = null
    if (!id) return
    let active = true
    onCleanup(() => {
      active = false
    })
    try {
      const entity = await entitiesService.get(id)
      if (active) loadedEntity.value = entity
    } catch (err) {
      console.error('[EntityPreview] Error fetching entity:', err)
    }
  },
  { immediate: true }
)
</script>

<template>
  <div class="DataProviderItem">
    <div class="d-flex gap-3" @click="emit('click', dataProviderItem)">
      <h2 v-if="showTitle" class="m-0 font-size-inherit font-weight-bold line-height-inherit">
        <RouterLink v-if="showLink" :to="routerLinkUrl">{{ title }}</RouterLink>
        <span v-else>{{ title }}</span>
      </h2>
    </div>
    <div v-if="showId" class="text-muted small-caps">
      {{ dataProviderItem.id }}
    </div>
  </div>
</template>

<script setup lang="ts">
import type { DataProvider } from '@/models/generated/canonical'
import { Routes } from '@/router/routes'
import { getDataProviderLabel } from '@/services/local/dataProviders'
import { computed } from 'vue'
import type { RouteLocationNamedRaw } from 'vue-router'

export interface DataProviderItemProps {
  dataProviderItem: DataProvider
  showTitle?: boolean
  showLink?: boolean
  showId?: boolean
}

const props = withDefaults(defineProps<DataProviderItemProps>(), {
  showTitle: true,
  showLink: true,
  showId: false
})

const emit = defineEmits<{
  click: [item: DataProvider]
}>()

const title = computed(() => getDataProviderLabel(props.dataProviderItem))

const routerLinkUrl = computed(
  () =>
    ({
      name: Routes.dataProvider.children.overview.name,
      params: { provider_id: props.dataProviderItem?.id }
    }) as RouteLocationNamedRaw
)
</script>

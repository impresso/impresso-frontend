<template>
  <div v-if="collections.length" class="CollectionLinks">
    <b-badge variant="light" class="mr-1 very-small-caps">{{ $t('collections') }}</b-badge>
    <span v-for="(collection, i) in collections" :key="collection.id" class="small">
      <RouterLink
        :to="{
          name: Routes.collections.children.collection.name,
          params: { collection_id: collection.id }
        }"
        :title="$t('viewCollection')"
        >{{ collection.title || collection.id }}</RouterLink
      ><template v-if="i < collections.length - 1">, </template>
    </span>
  </div>
</template>

<script setup lang="ts">
import { Routes } from '@/router/routes'

export interface CollectionLinksProps {
  collections: { id: string; title?: string }[]
}

defineProps<CollectionLinksProps>()
</script>

<i18n lang="json">
{
  "en": {
    "collections": "Collections",
    "viewCollection": "View collection"
  }
}
</i18n>

<template>
  <div v-if="ignoredFilterTypes.length" class="InfoIgnoredFilters mb-2">
    <em class="small">
      <slot>
        {{
          $t(
            'numbers.ignoredFilters',
            { n: $n(ignoredFilterTypes.length) },
            ignoredFilterTypes.length
          )
        }}
      </slot>
    </em>
    <InfoButton :name="infoButtonName" class="ml-1">
      <template #details>
        <details class="text-left border-top pt-2 mt-2">
          <summary>{{ $t('Details') }}</summary>
          <ul class="p-0 pl-3 m-0">
            <li v-for="(type, index) in ignoredFilterTypes" :key="index">
              {{
                $te(`label.${type}.filterTitle`)
                  ? $t(`label.${type}.filterTitle`)
                  : $t(`label.${type}.title`, 1)
              }}
            </li>
          </ul>
        </details>
      </template>
    </InfoButton>
    <ul v-if="showInline">
      <li v-for="(type, index) in ignoredFilterTypes" :key="index" class="small-caps">
        {{ $t(`label.${type}.title`, 1) }}
      </li>
    </ul>
  </div>
</template>

<script setup lang="ts">
import type { FilterType } from '@/models'
import InfoButton from './InfoButton.vue'

withDefaults(
  defineProps<{
    ignoredFilterTypes: FilterType[]
    infoButtonName?: string
    showInline?: boolean
  }>(),
  {
    infoButtonName: 'how-search-work-with-search-filters'
  }
)
</script>

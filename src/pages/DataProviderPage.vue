<template>
  <i-layout-section main width="auto">
    <template v-slot:header>
      <div class="container-xxl ml-0">
        <div class="row">
          <PageNavbarHeading :label="$t('provider')" :title="title" class="w-100" hideBorder>
            <template #actions v-if="isKnown">
              <OpenInSearchButton :filters="filters" />
            </template>
          </PageNavbarHeading>

          <div v-if="isKnown" class="col-12 mt-1">
            <ul class="nav nav-pills">
              <li v-for="tab in tabs" :key="tab.name" class="nav-item pl-2">
                <RouterLink
                  :to="{ name: tab.name, params: { provider_id: providerId } }"
                  class="nav-link"
                  :class="{ active: route.name === tab.name }"
                >
                  {{ $t(tab.label) }}
                </RouterLink>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </template>

    <template v-if="isKnown">
      <div v-if="isOverview" class="container-xxl my-3 ml-0 pl-4">
        <SearchFacetTimeline
          facetType="year"
          searchIndex="search"
          :title="$t('contentItemOverTime.title')"
          height="85px"
          :filters="filters"
          :errorLoadingItemsMessage="$t('timelineLoadError')"
          :listIsEmptyMessage="$t('noContentItems')"
          @update:state="onTimelineStateChange"
        >
          <template #afterHeader>
            <p class="small mb-2">{{ $t('contentItemOverTime.description') }}</p>
          </template>
          <template #tooltip="{ tooltip }">
            <div v-if="tooltip?.item">
              {{ $d(tooltip.item.t, 'year') }}
              &middot;
              <span
                v-html="
                  $t('numbers.contentItems', { n: $n(tooltip.item.w || 0) }, tooltip.item.w || 0)
                "
              />
            </div>
          </template>
        </SearchFacetTimeline>
      </div>

      <router-view
        v-if="!(isOverview && hasNoContentItems)"
        :item="{ id: providerId }"
        :listFilters="filters"
        :listIsEmptyMessage="$t('noContentItems')"
      />
    </template>

    <p v-else-if="providerId" class="alert alert-danger m-3" role="alert">
      {{ $t('unknownProvider', { id: providerId }) }}
    </p>
  </i-layout-section>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import type { Filter } from '@/models'
import { getImpressoMetadata } from '@/models/ImpressoMetadata'
import { Routes } from '@/router/routes'
import { getDataProviderLabel } from '@/services/local/dataProviders'
import OpenInSearchButton from '@/components/OpenInSearchButton.vue'
import PageNavbarHeading from '@/components/PageNavbarHeading.vue'
import SearchFacetTimeline from '@/components/SearchFacetTimeline.vue'
import type { SearchFacetTimelineState } from '@/components/SearchFacetTimeline.vue'

const route = useRoute()

const providerRoutes = Routes.dataProvider.children

const tabs = [
  { name: providerRoutes.overview.name, label: 'route.overview' },
  { name: providerRoutes.contentItems.name, label: 'route.contentItems' }
]

const providerId = computed(() => {
  const id = route.params.provider_id
  return typeof id === 'string' ? id : ''
})

const isOverview = computed(() => route.name === providerRoutes.overview.name)

// The timeline already says that there is nothing: don't repeat it below for the facets.
const hasNoContentItems = ref(false)
const onTimelineStateChange = ({ status, total }: SearchFacetTimelineState) => {
  hasNoContentItems.value = status === 'success' && total === 0
}

const title = computed(() =>
  providerId.value ? getDataProviderLabel({ id: providerId.value }) : ''
)

const isKnown = computed(() => {
  if (!providerId.value) return false
  const providers = getImpressoMetadata().impressoDataProviders
  // Without the list of providers (it could not be loaded) any id may be right.
  return !providers?.length || providers.some(({ id }) => id === providerId.value)
})

const filters = computed<Filter[]>(() => [{ type: 'partner', q: providerId.value }])
</script>

<i18n lang="json">
{
  "en": {
    "provider": "Provider",
    "unknownProvider": "There is no provider with the id \"{id}\".",
    "noContentItems": "There are currently no content items from this provider in Impresso.",
    "timelineLoadError": "Unable to load timeline data.",
    "contentItemOverTime": {
      "title": "Content items over time",
      "description": "Number of content items from this provider over time"
    },
    "route": {
      "overview": "Overview",
      "contentItems": "Content items"
    }
  }
}
</i18n>

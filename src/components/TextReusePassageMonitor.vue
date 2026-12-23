<template>
  <div class="TextReusePassageMonitor d-flex flex-column">
    <div class="flex-shrink-1 px-2">
      <div class="my-2 py-2 container border-bottom">
        <div class="row d-flex align-items-center">
          <div class="col-6 text-white">
            <ItemLabel v-if="textReuseCluster" type="textReuseCluster" :item="textReuseCluster" />
          </div>
          <div class="col-6 text-small">
            <p
              v-if="endPassage"
              class="m-0"
              v-html="
                $t(
                  'passages_in_same_cluster',
                  {
                    offset: endPassageOffset + 1,
                    n: totalPassages,
                    diffn: $n(diff.length - 1)
                  },
                  totalPassages
                )
              "
            />
            <p v-else-if="totalPassages >= 0 && totalPassages < 2">{{ $t('noOtherPassage') }}</p>
            <div
              v-if="totalPassages > 1"
              class="d-flex flex-row flex-wrap align-items-center gap-2"
            >
              <i-dropdown
                v-model="endPassageOrderBy"
                :options="
                  orderByOptions.map(value => ({
                    value,
                    text: $t(`sort_${value}`)
                  }))
                "
                class="d-inline-block my-2"
                size="sm"
                variant="outline-tertiary"
              />
              <pagination
                :total-rows="totalPassages"
                :per-page="1"
                :current-page="endPassageOffset + 1"
                @change="handlePaginationChange"
                class="mr-2"
              />
            </div>
          </div>
        </div>
      </div>
      <div class="container-fluid TextReusePassageMonitor_header">
        <div class="row">
          <div class="col-6">
            <TextReusePassageItemLabel :item="item" />
          </div>
          <div class="col-6 text-end">
            <TextReusePassageItemLabel v-if="endPassage" :item="endPassage" />
          </div>
        </div>
      </div>
    </div>
    <div class="position-relative flex-grow-1 mb-1">
      <div class="left w-50 position-absolute h-100">
        <p class="m-3 border-top border-tertiary pt-3" v-if="diff.length">
          <span v-for="(part, i) in diff" :key="i">
            <span v-if="part.added" class="added">{{ part.value }}</span>
            <span v-else-if="part.removed" class="removed">{{ part.value }}</span>
            <span v-else-if="part.value">{{ part.value }}</span>
          </span>
        </p>
        <p class="m-3 border-top border-tertiary pt-3" v-else>
          {{ item.content }}
        </p>
      </div>
      <div class="right w-50 position-absolute h-100 bg-dark">
        <p class="m-3 border-top border-tertiary pt-3">
          <span v-for="(part, i) in diff" :key="i">
            <span v-if="part.added" class="added">{{ part.value }}</span>
            <span v-else-if="part.removed" class="removed">{{ part.value }}</span>
            <span v-else-if="part.value">{{ part.value }}</span>
          </span>
        </p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { diffChars } from 'diff'
import type { Change } from 'diff'
import type { Filter } from '@/models'
import TextReusePassage from '@/models/TextReusePassage'
import TextReusePassageItemLabel from './modules/lists/TextReusePassageItemLabel.vue'
import Pagination from './modules/Pagination.vue'
import {
  textReusePassages as textReusePassagesService,
  textReuseClusters as textReuseClustersService
} from '@/services'
import ItemLabel from './modules/lists/ItemLabel.vue'
import TextReuseCluster from '@/models/TextReuseCluster'

export interface TextReuseItem {
  id: string
  article?: { id: string }
  content: string
  textReuseCluster: TextReuseCluster
}

// Props
export interface Props {
  item: TextReuseItem
  filters?: Filter[]
}

const props = withDefaults(defineProps<Props>(), {
  filters: () => []
})

// Constants
const OrderByOptions = ['date', '-date', 'size', '-size'] as const
type OrderByOption = (typeof OrderByOptions)[number]

// Reactive data
const totalPassages = ref<number>(-1)
const textReuseCluster = ref<TextReuseCluster | null>(null)
const endPassage = ref<TextReusePassage | null>(null)
const endPassageOrderBy = ref<OrderByOption>('-date')
const endPassageOffset = ref<number>(0)
const requestedOffset = ref<number | null>(null)
const orderByOptions = ref<readonly OrderByOption[]>(OrderByOptions)

// Methods data fetch
const fetchTextReuseCluster = async (id: string): Promise<TextReuseCluster | null> => {
  const response = await textReuseClustersService
    .get(id)
    .then(
      ({
        cluster
      }: {
        cluster: {
          id: string
          lexicalOverlap: number
          clusterSize: number
          timeCoverage: {
            from: string
            to: string
          }
        }
      }) => {
        return new TextReuseCluster({
          id: cluster.id,
          lexicalOverlap: cluster.lexicalOverlap,
          clusterSize: cluster.clusterSize,
          minDate: new Date(cluster.timeCoverage.from),
          maxDate: new Date(cluster.timeCoverage.to)
        })
      }
    )
    .catch(error => {
      console.error('[TextReusePassageMonitor] fetchTextReuseCluster', error)
      return null
    })
  return response
}
const handlePaginationChange = (page: number) => {
  requestedOffset.value = page - 1
}

const textReuseClusterId = computed(() => props.item.textReuseCluster.id)
const diff = computed((): Change[] => {
  if (endPassage.value) {
    return diffChars(props.item.content, endPassage.value.content)
  }
  return []
})

watch(
  textReuseClusterId,
  async (id, _, onCleanup) => {
    let stale = false
    onCleanup(() => {
      stale = true
    })
    textReuseCluster.value = null
    const cluster = await fetchTextReuseCluster(id)
    if (!stale) textReuseCluster.value = cluster
  },
  { immediate: true }
)

const sourceId = computed(() => props.item.id)
watch([textReuseClusterId, sourceId, endPassageOrderBy], () => {
  requestedOffset.value = null
  totalPassages.value = -1
})

watch(
  [textReuseClusterId, sourceId, endPassageOrderBy, requestedOffset],
  async ([clusterId, id, order, offset], _, onCleanup) => {
    let stale = false
    onCleanup(() => {
      stale = true
    })
    endPassage.value = null
    // Fetch both candidates together on opening. Explicit page choices are always honoured.
    try {
      const { data, total } = await textReusePassagesService.find({
        query: {
          offset: offset ?? 0,
          limit: offset === null ? 2 : 1,
          order_by: order,
          filters: [{ type: 'textReuseCluster', q: clusterId }],
          addons: { newspaper: 'text' }
        }
      })
      if (stale) return
      totalPassages.value = total
      const first = data[0]
      // ClusterItem uses the sample article ID in place of a passage ID.
      const isSource =
        first &&
        (String(first.id) === id ||
          (id === props.item.article?.id &&
            first.article?.id === id &&
            first.content === props.item.content))
      const index = offset === null && isSource ? 1 : 0
      endPassageOffset.value = offset ?? index
      if (data[index]) endPassage.value = new TextReusePassage(data[index])
    } catch (error) {
      if (!stale) console.error('[TextReusePassageMonitor] loadPassages', error)
    }
  },
  { immediate: true }
)
</script>
<style lang="scss">
.TextReusePassageMonitor .left,
.TextReusePassageMonitor .right {
  overflow: scroll;
  width: 50%;
}

.TextReusePassageMonitor .right {
  left: 50%;
}

.TextReusePassageMonitor .left p .added,
.TextReusePassageMonitor .right p .removed {
  display: none;
}

.TextReusePassageMonitor p .removed {
  color: inherit;
  opacity: 1;
}

.TextReusePassageMonitor p .added {
  color: inherit;
  font-weight: bold;
}

.TextReusePassageMonitor p .removed,
.TextReusePassageMonitor p .added {
  background-color: white;
}

.TextReusePassageMonitor p {
  color: var(--clr-grey-800);
}

.TextReusePassageMonitor p .added {
  background-color: #0c7bdc;
  color: white;
}

.TextReusePassageMonitor p .removed {
  background-color: #ffc20a;
  color: black;
}

.TextReusePassageMonitor_pagination {
  color: var(--clr-grey-800);
}
</style>

<i18n lang="json">
{
  "en": {
    "noOtherPassage": "No other passage is available for comparison.",
    "sort_date": "sort by date",
    "sort_-date": "sort by date (desc)",
    "sort_size": "sort by size",
    "sort_-size": "sort by size (desc)",
    "passages_in_same_cluster": "Compare the passage on the left side with passage <b>#{offset}</b> of <b>{ n }</b> in the same cluster (<b>{ diffn }</b> chars changes)."
  }
}
</i18n>

<template>
  <div class="ClusterItem">
    <span class="d-flex align-self-stretch flex-shrink-0 selection-indicator" />
    <TextReusePassageItemLabel :item="textReusePassageItem" class="border-left pl-2 my-2" />

    <div class="rounded border border-tertiary bg-white shadow-sm p-1">
      <Ellipsis
        v-bind:max-height="300"
        v-bind:initialHeight="200"
        :additional-height="50"
        @click.prevent.stop
      >
        <p class="text-sample p-2">
          <span>{{ item.textSampleContent }}</span>
        </p>
      </Ellipsis>
    </div>
    <div class="small text-muted mb-2" v-html="textReuseClusterSummary"></div>

    <div class="d-flex flex-wrap align-items-center gap-2">
      <b-button
        variant="outline-secondary"
        size="sm"
        class="TextReusePassageItem_compareBtn rounded shadow-sm"
        @click="handleClusterClick"
      >
        {{ $t('seeTextReuseCluster') }}
      </b-button>
      <ClusterPassagesLink :cluster-id="item.id" />
    </div>
    <CompareTextReusePassageModal
      :is-visible="isCompareTextReusePassageModalVisible"
      :item="textReusePassageItem"
      @dismiss="dismissCompareTextReusePassageModal"
    />
  </div>
</template>

<script>
import ClusterPassagesLink from '../textReuse/ClusterPassagesLink.vue'
import CompareTextReusePassageModal from '@/components/CompareTextReusePassageModal.vue'

import TextReusePassageItemLabel from './TextReusePassageItemLabel.vue'
import Ellipsis from '../Ellipsis.vue'

export default {
  name: 'ClusterItem',
  components: {
    ClusterPassagesLink,
    CompareTextReusePassageModal,
    TextReusePassageItemLabel,
    Ellipsis
  },
  props: {
    selected: Boolean,
    isObservable: Boolean,
    active: Boolean,
    showLink: Boolean,
    item: {
      // must be an instance of TextReuseCluster
      type: Object
    }
  },
  data() {
    return {
      isCompareTextReusePassageModalVisible: false
    }
  },
  methods: {
    handleClusterClick(event) {
      this.isCompareTextReusePassageModalVisible = true
      if (event) {
        event.stopPropagation()
      }
    },
    dismissCompareTextReusePassageModal() {
      this.isCompareTextReusePassageModalVisible = false
    }
  },
  computed: {
    textReusePassageItem() {
      return {
        id: this.item.textSampleArticle.id,
        title: this.item.textSampleTitle,
        newspaper: {
          id: this.item.textSampleArticle.id.split('-')[0]
        },
        date: this.item.textSampleDate,
        pageNumbers: this.item.textSamplePageNumbers ?? [],
        issue: {
          id: this.item.textSampleArticle.id.split('-i')[0]
        },
        article: {
          id: this.item.textSampleArticle.id
        },
        content: this.item.textSampleContent,
        textReuseCluster: {
          id: this.item.id,
          clusterSize: this.item.clusterSize,
          lexicalOverlap: this.item.lexicalOverlap,
          timeDifferenceDay: this.item.timeDifferenceDay,
          article: {
            id: this.item.textSampleArticle.id
          }
        }
      }
    },
    textReuseClusterSummary() {
      const clusterSizeLabel = this.$t(
        'numbers.clusterSize',
        {
          n: this.$n(this.item.clusterSize)
        },
        this.item.clusterSize
      )
      const lexicalOverlapLabel = this.$t(
        'numbers.lexicalOverlap',
        {
          n: this.$n(Math.round(this.item.lexicalOverlap * 100) / 100)
        },
        this.item.lexicalOverlap
      )

      return this.$t('textReuseClusterSummary', {
        clusterSize: clusterSizeLabel,
        lexicalOverlap: lexicalOverlapLabel,
        timespan: this.$t(
          'numbers.days',
          {
            n: this.item.timeDifferenceDay
          },
          this.item.timeDifferenceDay
        )
      })
    }
  }
}
</script>

<style lang="css">
.ClusterItem .selection-indicator {
  width: 0.25em;
}

.ClusterItem {
  max-width: 350px;
}

.ClusterItem .number {
  font-weight: bold;
}
</style>

<i18n lang="json">
{
  "en": {
    "numbers": {
      "days": "<span class='number'>{n}</span> day|<span class='number'>{n}</span> days"
    },
    "fromArticle": "From article",
    "seeTextReuseCluster": "Compare passages in cluster",
    "textReuseClusterSummary": "Cluster size: {clusterSize} with {lexicalOverlap} over {timespan}."
  }
}
</i18n>

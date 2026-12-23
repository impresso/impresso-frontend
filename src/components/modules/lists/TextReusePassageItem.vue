<template>
  <!-- on hover, show the buttons -->
  <div class="TextReusePassageItem">
    <div>
      <TextReusePassageItemLabel :item="item" class="border-left pl-2 my-2" />
    </div>
    <!-- {{ item.collections }} -->
    <div class="rounded border border-tertiary bg-white shadow-sm p-1">
      <Ellipsis
        v-bind:max-height="300"
        v-bind:initialHeight="200"
        :additional-height="0"
        @click.prevent.stop
      >
        <p class="text-sample p-2">
          <span>{{ item.content }}</span>
        </p>
      </Ellipsis>
    </div>
    <div
      class="small text-muted mb-2"
      v-if="!hideCompareButton"
      v-html="textReuseClusterSummary"
    ></div>

    <div v-if="!hideCompareButton" class="d-flex flex-wrap align-items-center gap-2">
      <b-button
        variant="outline-secondary"
        size="sm"
        class="TextReusePassageItem_compareBtn rounded shadow-sm"
        @click="handleClusterClick"
      >
        {{ $t('seeTextReuseCluster') }}
      </b-button>
      <ClusterPassagesLink :cluster-id="item.textReuseCluster.id" />
    </div>
    <Teleport to="body">
      <CompareTextReusePassageModal
        :is-visible="isCompareTextReusePassageModalVisible"
        :item="item"
        @dismiss="dismissCompareTextReusePassageModal"
      />
    </Teleport>
  </div>
</template>

<script>
import ClusterPassagesLink from '../textReuse/ClusterPassagesLink.vue'
import CompareTextReusePassageModal from '@/components/CompareTextReusePassageModal.vue'
import Ellipsis from '../Ellipsis.vue'
import TextReusePassageItemLabel from './TextReusePassageItemLabel.vue'

export default {
  components: {
    ClusterPassagesLink,
    // ClusterDetailsPanel,
    CompareTextReusePassageModal,
    TextReusePassageItemLabel,
    Ellipsis
  },
  props: {
    hideCompareButton: Boolean,
    selected: Boolean,
    isObservable: Boolean,
    active: Boolean,
    showLink: Boolean,
    item: {
      type: Object
    },
    click: {
      type: Function
    }
  },
  data() {
    return {
      isCompareTextReusePassageModalVisible: false
    }
  },
  methods: {
    handleClusterClick(e) {
      this.isCompareTextReusePassageModalVisible = true
      e.stopPropagation()
    },
    dismissCompareTextReusePassageModal() {
      this.isCompareTextReusePassageModalVisible = false
    }
  },
  computed: {
    textReuseClusterSummary() {
      const clusterSizeLabel = this.$t(
        'numbers.clusterSize',
        {
          n: this.$n(this.item.textReuseCluster.clusterSize)
        },
        this.item.textReuseCluster.clusterSize
      )
      const lexicalOverlapLabel = this.$t(
        'numbers.lexicalOverlap',
        {
          n: this.$n(Math.round(this.item.textReuseCluster.lexicalOverlap * 100) / 100)
        },
        this.item.textReuseCluster.lexicalOverlap
      )
      const sizeLabel = this.$t(
        'numbers.resultsAbsolute',
        {
          n: this.$n(this.item.size)
        },
        parseInt(this.item.size)
      )

      return this.$t('textReuseClusterSummary', {
        clusterSize: clusterSizeLabel,
        lexicalOverlap: lexicalOverlapLabel,
        size: sizeLabel,
        timespan: this.$t(
          'numbers.days',
          {
            n: this.item.textReuseCluster.timeDifferenceDay
          },
          this.item.textReuseCluster.timeDifferenceDay
        )
      })
    }
  }
}
</script>

<style lang="css">
/* .TextReusePassageItem_compareBtn {
  transition: opacity 0.2s ease-in-out;
  opacity: 0.9;
}
.TextReusePassageItem:hover .TextReusePassageItem_compareBtn {
  opacity: 1;
} */
.TextReusePassageItem {
  max-width: 350px;
}
.TextReusePassageItem h3 a {
  word-break: break-word;
}
.TextReusePassageItem .number {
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
    "seeTextReuseCluster": "Compare with other passages in cluster",
    "textReuseClusterSummary": "Cluster size: {clusterSize} with {lexicalOverlap} over {timespan}. Content length: {size} tokens."
  }
}
</i18n>

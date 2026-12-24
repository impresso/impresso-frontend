<template>
  <div class="FilterFacetBucket d-flex text-small">
    <b-form-checkbox v-model="isChecked" data-testid="filter-facet-bucket-checkbox">
    </b-form-checkbox>
    <item-selector
      v-if="bucket.item"
      hide-icon
      :id="bucketId"
      :item="bucket.item"
      :type="type"
      :searchIndex="searchIndex"
      class="text-decoration-none"
    >
      <item-label v-if="bucket.item" :item="bucket.item" :type="type" :label="bucket.label" />
      <span v-if="bucket.count > -1" class="ml-1 text-muted">
        (<span
          v-html="
            $t(
              type === 'collection' ? 'numbers.articlesMatchingSearchFilters' : 'numbers.results',
              { n: $n(bucket.count) },
              bucket.count
            )
          "
        />)
        <!-- {{ type }}-->
      </span>
    </item-selector>
    <item-label
      v-else
      :item="{ ...bucket.item, id: bucket.value }"
      :type="type"
      :label="bucket.label"
    />
  </div>
</template>

<script lang="ts">
import { PropType } from 'vue'
import ItemSelector from './ItemSelector.vue'
import ItemLabel from './lists/ItemLabel.vue'
import type { Bucket as IBucket } from '@/models'
import Bucket from '@/models/Bucket'

export default {
  name: 'FilterFacetBucket',
  emits: ['toggle-bucket'],
  data: () => ({
    operators: ['or', 'and', 'not'],
    operator: 'or'
  }),
  props: {
    bucket: {
      type: Object as PropType<
        IBucket & { checked?: boolean; operator?: string; item?: Bucket['item'] }
      >,
      required: true
    },
    /** The parent owns the selection, so that it can also clear it. */
    checked: {
      type: Boolean,
      default: false
    },
    type: {
      type: String as PropType<string>
    },
    isLoadingResults: {
      type: Boolean,
      default: true
    },
    searchIndex: {
      type: String,
      default: 'search'
    }
  },
  computed: {
    isChecked: {
      get() {
        return this.checked
      },
      set(checked) {
        this.$emit('toggle-bucket', { ...this.bucket, checked, operator: this.operator })
      }
    },
    selectedOperator() {
      return this.$t(`operator.${this.operator}`)
    },
    bucketId() {
      return String(this.bucket.value)
    }
  },
  methods: {
    selectOperator(operator) {
      this.operator = operator
    }
  },
  components: {
    ItemSelector,
    ItemLabel
  }
}
</script>

<style>
.FilterFacetBucket span,
.FilterFacetBucket label {
  font-variant: normal;
}

.FilterFacetBucket .ItemSelector {
  cursor: pointer;
}

.FilterFacetBucket .ItemSelector:hover {
  text-decoration: underline;
}
</style>

<i18n lang="json">
{
  "en": {
    "dates": {
      "lastModifiedDate": "Last-Modified-Date"
    },
    "operator": {
      "or": "included (OR)",
      "not": "excluded",
      "and": "include (AND)"
    }
  }
}
</i18n>

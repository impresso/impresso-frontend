<template>
  <div v-if="fields.length" class="ImageTypes d-flex align-items-start gap-2">
    <div v-if="visibleFields.length">
      <div v-for="{ key, filterType, label, value } in visibleFields" :key="key">
        <span class="small-caps">{{ $t(`label.${filterType}.filterTitle`) }}</span>
        {{ ' ' }}
        <ImageTypeLabel :label="label" :value="value" />
      </div>
    </div>
    <InfoButton
      :name="$t('details_title')"
      :default-content="$t('details_summary')"
      related-faq-id="why-does-the-image-search-have-limited-filters"
      teleport
    >
      <template #details>
        <dl class="text-left mt-2 mb-0">
          <template v-for="{ key, filterType, label, value } in fields" :key="key">
            <dt class="small-caps">{{ $t(`label.${filterType}.filterTitle`) }}</dt>
            <dd class="mb-2">
              {{ label }}
              <div v-if="value" class="ImageTypes__value">{{ value }}</div>
            </dd>
          </template>
        </dl>
      </template>
    </InfoButton>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import InfoButton from '@/components/base/InfoButton.vue'
import ImageTypeLabel from '@/components/ImageTypeLabel.vue'
import { getImageTypeFields, getVisibleImageTypeFields } from '@/logic/imageTypes'
import type { Filter, IImage } from '@/models'

export interface ImageTypesProps {
  image: Pick<IImage, 'imageTypes' | 'imageTypeValues'>
  /** Active filters. Categories the user filters by are always shown. */
  filters?: Filter[]
}

const props = withDefaults(defineProps<ImageTypesProps>(), { filters: () => [] })

const fields = computed(() => getImageTypeFields(props.image))
const visibleFields = computed(() => getVisibleImageTypeFields(fields.value, props.filters))
</script>

<style scoped>
.ImageTypes__value {
  font-family: var(--bs-font-monospace);
  font-size: var(--impresso-font-size-smallcaps);
  overflow-wrap: anywhere;
}
</style>

<i18n lang="json">
{
  "en": {
    "details_title": "Automatic classification",
    "details_summary": "A model assigned these categories, so errors are possible. The name used in the data is shown below each category."
  }
}
</i18n>

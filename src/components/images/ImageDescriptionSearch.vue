<template>
  <div class="ImageDescriptionSearch">
    <SearchInput
      :model-value="modelValue"
      :placeholder="$t('placeholder')"
      :submit-title="$t('submit')"
      :disabled="!isLoggedIn"
      icon="brainElectricity"
      data-testid="image-description-input"
      submit-testid="image-description-submit"
      @submit="emit('update:modelValue', $event.q)"
    >
      <template v-if="modelValue" #append>
        <button
          type="button"
          class="btn btn-outline-primary px-2 pt-1"
          :title="$t('clear')"
          :aria-label="$t('clear')"
          data-testid="image-description-clear"
          @click="emit('update:modelValue', '')"
        >
          <Icon name="cross" :stroke-width="2" :height="16" :width="16" />
        </button>
      </template>
    </SearchInput>
    <p class="small text-muted mt-1 mb-0">
      {{ $t(isLoggedIn ? 'hint' : 'loginRequired') }}
    </p>
  </div>
</template>

<script setup lang="ts">
import Icon from '@/components/base/Icon.vue'
import SearchInput from '@/components/modules/SearchInput.vue'

/**
 * Field to find images by describing what they show. The description is compared
 * with the images themselves, not with their captions.
 */
export interface ImageDescriptionSearchProps {
  /** The description of the current search, empty if there is none. */
  modelValue?: string
  /** The service that prepares the description needs an account. */
  isLoggedIn?: boolean
}

withDefaults(defineProps<ImageDescriptionSearchProps>(), {
  modelValue: '',
  isLoggedIn: false
})

const emit = defineEmits<{
  (e: 'update:modelValue', description: string): void
}>()
</script>

<i18n lang="json">
{
  "en": {
    "placeholder": "Describe the image you are looking for ...",
    "submit": "Search by description",
    "clear": "Remove the description",
    "hint": "Compares your description with the images themselves, not with their captions.",
    "loginRequired": "Log in to find images by describing them."
  }
}
</i18n>

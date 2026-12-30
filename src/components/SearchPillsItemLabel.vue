<template>
  <span class="label" :class="[...(label.classNames || []), contextClass]">
    <template v-for="(token, index) in label.tokens" :key="`token-${index}`">
      <template v-if="token.type === 'translation'">
        {{
          String($t(token.translationKey)).startsWith('buckets.')
            ? token.fallback
            : $t(token.translationKey)
        }}
      </template>
      <span v-else-if="token.html" v-html="token.value"></span>
      <template v-else>{{ withPrecision(token.value) }}</template>
      <span v-if="index < label.tokens.length - 1" class="op or px-1">{{
        $t(label.operatorKey)
      }}</span>
    </template>
    <span v-if="label.hiddenCount > 0"
      >&nbsp;{{ $t('items.hidden', { count: label.hiddenCount }) }}</span
    >
  </span>
</template>

<script setup lang="ts">
export type LabelToken =
  | {
      type: 'translation'
      translationKey: string
      fallback: string
    }
  | {
      type: 'text'
      value: string
      html?: boolean
    }

export interface SearchPillsItemLabelData {
  tokens: LabelToken[]
  operatorKey: string
  hiddenCount: number
  classNames: string[]
  includePrecision?: boolean
}

export interface SearchPillsItemLabelProps {
  label: SearchPillsItemLabelData
  contextClass?: string
  precision?: string
}

const props = withDefaults(defineProps<SearchPillsItemLabelProps>(), {
  contextClass: undefined,
  precision: undefined
})

/** Mark each term separately, so that `"a" or "b"` differs from the phrase `"a or b"`. */
const withPrecision = (value: string): string => {
  if (!props.label.includePrecision || value.startsWith('"')) return value
  if (props.precision === 'exact') return `"${value}"`
  if (props.precision === 'fuzzy') return `${value}~`
  if (props.precision === 'soft') return `[${value}]`
  return value
}
</script>
<i18n type="json">
{
  "en": {
    "items.hidden": "... ({count} more)"
  }
}
</i18n>

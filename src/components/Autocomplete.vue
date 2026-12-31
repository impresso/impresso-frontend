<template>
  <section
    :class="`search-bar Autocomplete ${bodyClass} ${showSuggestions ? 'show' : ''}`"
    ref="autocomplete"
  >
    <SearchModeSwitch
      v-if="enableModeSwitch"
      class="mb-2"
      :model-value="searchMode"
      :modes="availableSearchModes"
      @update:model-value="handleSearchModeChanged"
    />
    <div class="d-flex gap-1">
      <SearchInput
        ref="input"
        class="flex-grow-1"
        v-model="q"
        :placeholder="
          (searchMode === 'keyword' && keywordPlaceholder) ||
          $t(`searchModes.${searchMode}.placeholder`)
        "
        :icon="searchModeIcon"
        :submit-title="$t(`searchModes.${searchMode}.submit`)"
        :submit-on-enter="false"
        data-testid="autocomplete-input"
        submit-testid="add-keyword-button"
        @update:model-value="search"
        @focus="handleInputFocus"
        @blur="handleInputBlur"
        @keyup="keyup"
        @submit="handleModeSubmit"
      >
        <template #append>
          <slot name="append"></slot>
        </template>
      </SearchInput>
      <slot name="extra-actions"></slot>
    </div>
    <slot name="hint" :search-mode="searchMode" />
    <div class="suggestions position-absolute pb-2" v-show="showSuggestions">
      <p v-if="queryProblem" class="query-hint small m-0 px-2 py-2 border-bottom" role="alert">
        {{ $t(`queryHint.${queryProblem}`) }}
      </p>
      <p
        v-else-if="phraseWords.length"
        class="query-hint small m-0 px-2 py-2 border-bottom"
        data-testid="phrase-hint"
      >
        {{ $t(`queryHint.${orExample ? 'phraseExample' : 'phrase'}`, { example: orExample }) }}
      </p>
      <!-- Static Search Actions -->
      <div
        class="suggestion d-flex align-items-center justify-content-between px-2 py-1"
        v-for="(suggestion, index) in staticSuggestions"
        :key="index"
        @click="submitStaticSuggestion(suggestion)"
        :data-idx="suggestion.idx"
        @mouseover="select(suggestion)"
        :class="{ selected: selectedIndex === suggestion.idx }"
      >
        <span class="text-truncate" v-if="suggestion.h" v-html="suggestion.h" />
        <b class="text-truncate" v-else>{{ q }}</b>
        <div class="text-muted text-nowrap">
          <span class="small">{{ keywordLabel || $t(`label.${suggestion.type}.title`) }}</span>
          <span> ↵</span>
        </div>
      </div>

      <!-- Dynamic Suggestion Sections -->
      <div v-for="(type, i) in suggestionTypes" :key="i">
        <div :title="$t(`label.${type}.title`)">
          <!-- Section Header (Includes Mention Entities) -->
          <div class="border-top very-small-caps text-muted px-2 py-1">
            {{ $t('label.' + type + '.title', suggestionIndex[type]?.length || 0) }}
            <InfoButton
              v-if="type === 'mention'"
              name="what-is-the-difference-between-a-mention-and-a-linked-entity"
              teleport
            >
              <template #trigger>
                <span class="icon-link dripicons-information" aria-hidden="true"></span>
                <span class="sr-only">{{ $t('mentionHelp') }}</span>
              </template>
            </InfoButton>
          </div>

          <div
            v-for="(s, j) in suggestionIndex[type]"
            :key="j"
            @click="submit(s)"
            @mouseover="select(s)"
            :data-idx="s.idx"
            class="suggestion px-2 py-1"
            :class="{
              selected: selectedIndex === s.idx
            }"
          >
            <!-- More like this CTA row -->
            <div
              v-if="s.fake && type !== 'mention'"
              class="d-flex align-items-center justify-content-between w-100"
              :title="$t(`label.${type}.moreLikeThis`)"
            >
              <b class="text-truncate">{{ q }}</b>
              <span class="text-nowrap small text-muted"
                >{{ $t(`label.${type}.moreLikeThis`) }} →</span
              >
            </div>

            <!-- Standard Entity & Mention Rows -->
            <div v-else class="small d-flex align-items-center justify-content-between w-100">
              <div class="d-flex align-items-center gap-2 text-truncate me-2">
                <Icon
                  v-if="typeIconMap[type]"
                  :name="typeIconMap[type]"
                  :width="13"
                  :height="13"
                  class="text-muted flex-shrink-0"
                />
                <span
                  class="text-truncate"
                  v-if="
                    ['location', 'person', 'organisation', 'newsagency', 'radiostation'].includes(
                      type
                    )
                  "
                  v-html="s.h"
                />
                <span
                  class="text-truncate"
                  v-if="['collection', 'newspaper'].includes(type)"
                  v-html="s.item?.name"
                />
                <span
                  class="text-truncate"
                  v-if="['topic', 'mention'].includes(type)"
                  v-html="s.h"
                />
                <span v-if="type === 'month'">{{ $t(`buckets.month.${s.item?.id}`) }}</span>
                <span v-if="type === 'daterange' && s.daterange">
                  {{ $d(s.daterange.start, 'compactUtc') }}
                  <template v-if="!isSingleDay(s.daterange)">
                    – {{ $d(s.daterange.end, 'compactUtc') }}
                  </template>
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, nextTick, ref } from 'vue'
import FilterFactory from '@/models/FilterFactory'
import { getImplicitPhraseWords, parseKeywordQuery } from '@/logic/keywordQuery'
import type { KeywordQueryProblem, KeywordQueryResult } from '@/logic/keywordQuery'
import { useAutocompleteStore } from '@/stores/autocomplete'
import { useUserStore } from '@/stores/user'
import { findMonths } from '@/logic/months'
import type Daterange from '@/models/Daterange'
import type { FacetType, Filter } from '@/models'
import { useClickOutside } from '@/composables/useClickOutside'
import InfoButton from './base/InfoButton.vue'
import Icon from './base/Icon.vue'
import SearchInput from './modules/SearchInput.vue'
import SearchModeSwitch from './SearchModeSwitch.vue'
import type { SearchMode } from './SearchModeSwitch.vue'

const AVAILABLE_TYPES = [
  'month',
  'daterange',
  'newspaper',
  'topic',
  'location',
  'person',
  'organisation',
  'newsagency',
  'radiostation',
  'collection',
  'mention'
] as const

// Suggestion types without a "more like this" row that opens the explorer.
const TypesWithoutExplorer: string[] = [
  'month',
  'daterange',
  'mention',
  'newsagency',
  'radiostation'
]

// Maps suggestion types to corresponding Icon component names
const typeIconMap: Record<string, string> = {
  month: 'month',
  daterange: 'daterange',
  newspaper: 'newspaper',
  topic: 'label',
  location: 'position',
  person: 'user',
  organisation: 'organisation',
  newsagency: 'newsagency',
  radiostation: 'antennaSignalTag',
  collection: 'collection',
  mention: 'mention'
}

// Suggestion types that are not valid filter types on their own are
// mapped to the filter type supported by the search API.
const suggestionToFilterType: Record<string, FacetType> = {
  newspaper: 'mediaSource',
  newsagency: 'nag',
  radiostation: 'entity'
}

interface InitialSuggestion {
  type: string
  h?: string
  idx?: number
}

interface Suggestion extends Record<string, any> {
  type: string
  idx?: number
  fake?: boolean
  h?: string
  item?: Record<string, any>
  daterange?: Daterange
}

interface SubmitPayload {
  type?: string
  daterange?: Daterange
  item?: Record<string, any>
  q?: string
  fake?: boolean
  idx?: number
}

export type KeywordType = 'string' | 'title'

export interface AutocompleteProps {
  bodyClass?: string
  variant?: string
  filters?: Filter[]
  enableModeSwitch?: boolean
  searchMode?: SearchMode
  availableSearchModes?: SearchMode[]
  /** Suggestion types to offer. All of them when not set. */
  allowedSuggestionTypes?: string[]
  /** Replaces the placeholder of the keyword mode. */
  keywordPlaceholder?: string
  /** Filters that typed keywords can become. The first one is the default. */
  keywordTypes?: KeywordType[]
  /** Replaces the label of the typed keywords in the list of suggestions. */
  keywordLabel?: string
  /** Leaves out the "More ..." rows, for pages that do not handle `openExplorer`. */
  withoutExplorer?: boolean
}

const props = withDefaults(defineProps<AutocompleteProps>(), {
  bodyClass: '',
  variant: 'primary',
  filters: () => [],
  enableModeSwitch: false,
  searchMode: 'keyword',
  availableSearchModes: () => ['keyword', 'semantic', 'prompt'],
  keywordTypes: () => ['string', 'title'],
  withoutExplorer: false
})

const enabledTypes = computed(() =>
  props.allowedSuggestionTypes
    ? AVAILABLE_TYPES.filter(type => props.allowedSuggestionTypes!.includes(type))
    : AVAILABLE_TYPES
)

const emit = defineEmits<{
  (e: 'submit', filter: Filter | Filter[]): void
  (e: 'submitEmpty'): void
  (e: 'input-focus', focused: boolean): void
  (e: 'openExplorer', options: { initialQ: string; initialType: FacetType }): void
  (e: 'update:searchMode', mode: SearchMode): void
  (e: 'submitSemantic', text: string): void
  (e: 'submitPrompt', prompt: string): void
}>()

// Stores
const autocompleteStore = useAutocompleteStore()
const userStore = useUserStore()

// Refs
const q = ref('')
const showSuggestions = ref(false)
const selectedIndex = ref(0)
const queryProblem = ref<KeywordQueryProblem>()
const recentSuggestions = ref<InitialSuggestion[]>([])
const collectionSuggestions = ref<Suggestion[]>([])
const generalSuggestions = ref<Suggestion[]>([])
const monthSuggestions = computed<Suggestion[]>(() =>
  findMonths(q.value).map(id => ({ type: 'month', item: { id } }))
)
const suggestions = computed(() => [
  ...monthSuggestions.value,
  ...generalSuggestions.value,
  ...collectionSuggestions.value
])
let searchSequence = 0

const autocomplete = ref<HTMLElement>()
const input = ref<InstanceType<typeof SearchInput>>()
// Root element of the SearchInput, used for click-outside detection.
const inputGroupEl = computed<HTMLElement | null>(
  () => (input.value?.$el as HTMLElement | undefined) ?? null
)

// Computed
const staticSuggestions = computed(() => {
  const typed: InitialSuggestion[] = props.keywordTypes.map(type => ({ type }))
  return typed.concat(recentSuggestions.value).map(
    (d, idx) =>
      ({
        ...d,
        idx
      }) as Suggestion
  )
})

const suggestionData = computed(() => {
  const index: Record<string, Suggestion[]> = {}

  suggestions.value.forEach(item => {
    const type = item.type as string
    if (!index[type]) {
      index[type] = []
    }
    index[type].push(item)
  })

  let idx = staticSuggestions.value.length - 1
  let selectableSuggestionsList: Suggestion[] = [...staticSuggestions.value]

  enabledTypes.value.forEach(type => {
    if (index[type]) {
      index[type] = index[type].map(d => {
        idx += 1
        return {
          ...d,
          idx
        }
      })

      if (!props.withoutExplorer && !TypesWithoutExplorer.includes(type)) {
        idx += 1
        index[type].push({
          type,
          fake: true,
          idx
        } as Suggestion)
      }
    }

    selectableSuggestionsList = selectableSuggestionsList.concat(index[type] || [])
  })

  return {
    index,
    maxSelectedIndex: idx,
    selectableSuggestions: selectableSuggestionsList
  }
})

const suggestionIndex = computed(() => suggestionData.value.index)
const selectableSuggestions = computed(() => suggestionData.value.selectableSuggestions)
const maxSelectedIndex = computed(() => suggestionData.value.maxSelectedIndex)

const suggestionTypes = computed(() => {
  return enabledTypes.value.filter(type => !!suggestionIndex.value[type])
})

const phraseWords = computed(() => getImplicitPhraseWords(q.value))
// Longer phrases and words with punctuation or digits do not make a helpful example.
const orExample = computed(() =>
  phraseWords.value.length === 2 && phraseWords.value.every(word => /^\p{L}{2,}$/u.test(word))
    ? phraseWords.value.join(' OR ')
    : ''
)

const searchModeIcon = computed(() => {
  const icons = {
    keyword: 'search',
    semantic: 'brainElectricity',
    prompt: 'sparks'
  } as const

  return icons[props.searchMode]
})

// Methods
const search = () => {
  const sequence = ++searchSequence
  generalSuggestions.value = []
  collectionSuggestions.value = []
  selectedIndex.value = 0
  queryProblem.value = undefined
  if (props.searchMode !== 'keyword') {
    hideSuggestions()
    return
  }

  showSuggestions.value = q.value.length > 0

  if (q.value.length) {
    const res = autocompleteStore.suggestRecentQuery(q.value)
    recentSuggestions.value = res.map(d => ({
      ...d,
      type: props.keywordTypes[0]
    }))
  }

  const query = q.value.trim()
  if (query.length < 2) return

  // Each source replaces only its own results, even when responses arrive out of order.
  const isCurrent = () => sequence === searchSequence && query === q.value.trim()
  autocompleteStore.search(query).then(res => {
    if (isCurrent()) generalSuggestions.value = res
  })

  const user = userStore.user
  // The collections service accepts terms of up to 200 characters.
  if (user && query.length <= 200) {
    autocompleteStore.suggestCollections(query).then(res => {
      if (isCurrent() && userStore.user === user) collectionSuggestions.value = res
    })
  }
}

const handleSearchModeChanged = async (mode: SearchMode) => {
  emit('update:searchMode', mode)
  await nextTick()
  input.value?.focus()
}

const handleModeSubmit = () => {
  const text = q.value.trim()

  if (props.searchMode === 'semantic') {
    emit('submitSemantic', text)
    q.value = ''
    hideSuggestions()
    return
  } else if (props.searchMode === 'prompt') {
    emit('submitPrompt', text)
    q.value = ''
    hideSuggestions()
    return
  }

  if (!text) {
    emit('submitEmpty')
    return
  }

  if (props.searchMode === 'keyword') {
    submit({ type: props.keywordTypes[0], q: text })
    return
  }

  q.value = ''
  hideSuggestions()
}

const submitStaticSuggestion = (suggestion: Suggestion) => {
  const sq = String(suggestion.q || q.value || '').trim()
  if (sq.length) {
    submit({
      type: suggestion.type,
      q: sq
    })
  }
}

const readQuery = (type: string, text: string): KeywordQueryResult => {
  // The name of a mention is not typed, so it has no operators.
  if (type === 'mention') return { filters: [{ q: [text], op: 'OR', context: 'include' }] }

  const result = parseKeywordQuery(text)
  // Title filters with the same operator and context are merged into one (see `optimizeFilters`),
  // which would turn `(a OR b) AND (c OR d)` into `a OR b OR c OR d`.
  const alternatives = result.filters?.filter(
    ({ op, context }) => op === 'OR' && context === 'include'
  )
  if (type === 'title' && alternatives && alternatives.length > 1) return { problem: 'mixed' }
  return result
}

const submit = (payload?: SubmitPayload) => {
  if (!payload) return

  const { type, daterange, item = daterange ?? {}, q: queryStr, fake = false } = payload

  if (fake) {
    emit('openExplorer', {
      initialQ: q.value.trim(),
      initialType: suggestionToFilterType[type as string] ?? (type as FacetType)
    })
    q.value = ''
  } else if (['string', 'title', 'mention'].includes(type || '')) {
    const sq = String(queryStr || (item as any).name || q.value || '').trim()
    if (sq.length) {
      const { filters, problem } = readQuery(type!, sq)
      if (problem) {
        // Keep the text, so that it can be corrected.
        queryProblem.value = problem
        showSuggestions.value = true
        return
      }
      autocompleteStore.saveRecentQuery(sq)
      const submitted = filters.map(filter => FilterFactory.create({ type: type!, ...filter }))
      emit('submit', submitted.length === 1 ? submitted[0] : submitted)
      q.value = ''
    } else {
      emit('submitEmpty')
    }
  } else {
    const filterType = suggestionToFilterType[type as string] ?? (type as FacetType)
    emit(
      'submit',
      FilterFactory.create({
        type: filterType,
        q: [(item as any).id],
        items: [item]
      })
    )
    q.value = ''
  }

  hideSuggestions()
}

const isSingleDay = ({ start, end }: Daterange) =>
  start.toISOString().slice(0, 10) === end.toISOString().slice(0, 10)

const select = (suggestion: Suggestion) => {
  selectedIndex.value = suggestion.idx ?? 0
}

const handleInputFocus = (e: FocusEvent) => {
  showSuggestions.value = q.value.length > 0
  ;(e.target as HTMLInputElement)?.select?.()
  emit('input-focus', true)
}

const focusInputAfterEnter = () => {
  input.value?.focus()
  input.value?.select()
  emit('input-focus', true)
}

const handleInputBlur = () => {
  emit('input-focus', false)
}

const hideSuggestions = () => {
  showSuggestions.value = false
}

const keyup = (event: KeyboardEvent) => {
  if (props.searchMode !== 'keyword') {
    if (event.key === 'Enter') {
      handleModeSubmit()
      focusInputAfterEnter()
    } else if (event.key === 'Escape') {
      hideSuggestions()
    }
    return
  }

  switch (event.key) {
    case 'Enter':
      submit(selectableSuggestions.value[selectedIndex.value])
      focusInputAfterEnter()
      break
    case 'ArrowDown':
      selectedIndex.value += 1
      break
    case 'ArrowUp':
      selectedIndex.value -= 1
      break
    case 'Escape':
      hideSuggestions()
      break
    default:
      break
  }

  if (selectedIndex.value > maxSelectedIndex.value) {
    selectedIndex.value = 0
  } else if (selectedIndex.value < 0) {
    selectedIndex.value = maxSelectedIndex.value
  }
}

useClickOutside(autocomplete, () => hideSuggestions(), inputGroupEl)

/** Focus the underlying search field. */
const focus = () => {
  input.value?.focus()
}

defineExpose({ focus })
</script>

<style lang="css">
.Autocomplete {
  position: relative;
}

.Autocomplete .SearchInput .search-input {
  border: 1px solid var(--impresso-color-black, #111827);
  border-top-left-radius: var(--border-radius-sm, 4px);
  border-bottom-left-radius: var(--border-radius-sm, 4px);
  background-color: var(--clr-white, #ffffff);
  box-shadow: var(--bs-box-shadow-sm);
  color: var(--impresso-color-black, #111827);
}

.Autocomplete .SearchInput .search-input:focus {
  background-color: var(--clr-white, #ffffff);
}

.Autocomplete .SearchInput .search-input::placeholder {
  color: var(--clr-grey-300, #6b7280);
  opacity: 1;
}

.Autocomplete.show .SearchInput .search-input {
  border-bottom-left-radius: 0;
}

.Autocomplete .suggestions {
  width: 100%;
  z-index: 1050;
  background-color: var(--clr-white, #ffffff);
  border-bottom-right-radius: var(--border-radius-md, 6px);
  border-bottom-left-radius: var(--border-radius-md, 6px);
  border: 1px solid var(--clr-grey-300, #d1d5db);
  border-top: 0;
  box-shadow: 0 8px 20px rgba(0, 0, 0, 0.12);
  overflow: hidden;
}

.Autocomplete .query-hint {
  color: inherit;
  white-space: normal;
}

.Autocomplete .suggestion {
  cursor: pointer;
}

.Autocomplete .suggestion.selected {
  background-color: var(--impresso-color-yellow, #ffeb78);
  color: var(--impresso-color-black, #111827);
}

.Autocomplete .suggestion.selected * {
  color: inherit !important;
}

.bg-dark.Autocomplete .suggestions {
  background-color: #2a2e33;
  border-color: #4b5563;
  border-top: 0;
}

.bg-dark.Autocomplete .suggestion-section-header {
  color: #9ca3af;
  border-top-color: #374151;
}

.bg-dark.Autocomplete .SearchInput .search-input:focus {
  background-color: var(--impresso-color-black);
  color: #ffffff;
  box-shadow: 0 0 0 4px var(--impresso-color-yellow-alpha-30) !important;
}

.bg-dark.Autocomplete.show .search-input,
.bg-dark.Autocomplete.show .search-input:focus {
  border-color: var(--impresso-color-yellow, #fef08a) !important;
  background-color: #2a2e33 !important;
  color: #ffffff;
}

.bg-dark.Autocomplete > .d-flex > button,
.bg-dark.Autocomplete .input-group-append button {
  border-color: var(--impresso-color-white-alpha-50, #ffffff) !important;
  color: var(--impresso-color-white-alpha-50, #ffffff);
  background-color: transparent;
}
.bg-dark.Autocomplete > .d-flex > button:hover,
.bg-dark.Autocomplete .input-group-append button:hover {
  border-color: var(--impresso-color-yellow, #fef08a) !important;
  color: var(--impresso-color-yellow, #fef08a);
}
.bg-dark.Autocomplete.show .input-group-append button {
  border-color: var(--impresso-color-yellow, #fef08a) !important;
  color: var(--impresso-color-yellow, #fef08a);
}

.Autocomplete.bg-dark .search-input {
  border-color: var(--impresso-color-white-alpha-50, #ffffff) !important;
  background-color: var(--impresso-color-black);
  color: var(--clr-white, #ffffff);
}
.Autocomplete.bg-dark .search-input:hover {
  border-color: var(--impresso-color-yellow, #fef08a) !important;
  color: var(--impresso-color-yellow, #fef08a);
}
</style>

<i18n lang="json">
{
  "en": {
    "mentionHelp": "About mentions and linked entities",
    "queryHint": {
      "phrase": "Searched as an exact phrase. To find any of the words, type OR in capital letters between them.",
      "phraseExample": "Searched as an exact phrase. To find either word, type {example}.",
      "mixed": "This combination of AND, OR and NOT is not supported. Use parentheses to group alternatives, for example (vente OR vins) AND prix. To search for these words literally, put the text in double quotes.",
      "incomplete": "A word or a parenthesis is missing. To search for AND, OR or NOT as a word, put the text in double quotes."
    },
    "searchModes": {
      "keyword": {
        "placeholder": "Search by keyword",
        "submit": "Search by keyword"
      },
      "semantic": {
        "placeholder": "Describe what you are looking for",
        "submit": "Search semantically"
      },
      "prompt": {
        "placeholder": "...Start a conversation with Barista",
        "submit": "Ask Barista"
      }
    },
    "placeholder": {
      "search": "search for ... | add keyword to search"
    },
    "label": {
      "string": {
        "title": "Search in article contents"
      },
      "mention": {
        "title": "Mentioned Entities (Unlinked)"
      },
      "title": {
        "title": "Search in article titles"
      },
      "month": {
        "title": "Month of publication (any year)"
      },
      "topic": {
        "title": "Suggested Topics",
        "moreLikeThis": "More Topics ..."
      },
      "person": {
        "title": "Suggested Persons",
        "moreLikeThis": "More Persons ..."
      },
      "location": {
        "title": "Suggested Locations",
        "moreLikeThis": "More Locations ..."
      },
      "organisation": {
        "title": "Suggested Organisations",
        "moreLikeThis": "More Organisations ..."
      },
      "collection": {
        "title": "Suggested Collections",
        "moreLikeThis": "More Collections ..."
      },
      "newspaper": {
        "title": "Suggested media sources",
        "moreLikeThis": "More media sources ..."
      },
      "daterange": {
        "title": "Filter by date of publication",
        "item": "From {start} to {end}"
      }
    }
  }
}
</i18n>

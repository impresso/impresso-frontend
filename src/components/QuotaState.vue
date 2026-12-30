<template>
  <div class="QuotaState border rounded p-3 bg-light shadow-sm">
    <div class="d-flex justify-content-between align-items-center mb-2">
      <div class="small-caps-bold">
        {{ $t('title') }}
        <InfoButton name="am-i-allowed-to-automatically-mass-download-newspaper-images-and-texts" />
      </div>
    </div>
    <LoadingBlock v-if="isLoading" />
    <Alert v-else-if="error" type="error">{{ error.message }}</Alert>
    <p v-else-if="state && !state.enabled" class="small text-muted m-0">{{ $t('notEnforced') }}</p>
    <div v-else-if="state">
      <div class="d-flex justify-content-between align-items-baseline">
        <span class="font-weight-bold">{{ $n(state.used) }} / {{ $n(state.quota) }}</span>
        <span class="small text-muted">{{ $n(state.percentageUsed / 100, 'percent') }}</span>
      </div>
      <div
        class="progress my-2"
        role="progressbar"
        :aria-valuenow="state.percentageUsed"
        aria-valuemin="0"
        aria-valuemax="100"
      >
        <div
          class="progress-bar"
          :class="barClass"
          :style="{ width: `${state.percentageUsed ?? 0}%` }"
        ></div>
      </div>
      <div class="small" v-html="$t('remaining', { n: $n(state.remaining) })"></div>
      <div v-if="resetLabel" class="small" v-html="$t('resetsIn', { time: resetLabel })"></div>

      <p class="small text-muted mt-2 mb-0">{{ $t('description') }}</p>
    </div>
    <div class="mt-2">
      <button
        type="button"
        class="btn btn-sm btn-outline-secondary d-flex align-items-center gap-2 pr-1"
        :disabled="isLoading || isCoolingDown"
        :title="$t('refresh')"
        :aria-label="$t(buttonLabelKey)"
        @click="refresh"
      >
        <span>{{ $t(buttonLabelKey) }}</span>
        <Icon name="refreshCircle" aria-hidden="true" />
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import Alert from 'impresso-ui-components/components/Alert.vue'
import LoadingBlock from '@/components/LoadingBlock.vue'
import { quota as quotaService } from '@/services'
import InfoButton from './base/InfoButton.vue'
import Icon from './base/Icon.vue'

export interface QuotaStateResponse {
  enabled: boolean
  quota?: number
  used?: number
  remaining?: number
  percentageUsed?: number
  windowDays?: number
  secondsUntilReset?: number
}

const REFRESH_THROTTLE_MS = 5000
const MIN_LOADING_MS = 500

const isLoading = ref(false)
const isCoolingDown = ref(false)
let cooldownTimer: ReturnType<typeof setTimeout> | undefined
const error = ref<Error | null>(null)
const state = ref<QuotaStateResponse | null>(null)

const buttonLabelKey = computed(() => {
  if (isLoading.value) return 'actions.loading'
  return isCoolingDown.value ? 'actions.updated' : 'actions.refresh'
})

const barClass = computed(() => {
  const pct = state.value?.percentageUsed ?? 0
  if (pct >= 90) return 'bg-danger'
  if (pct >= 70) return 'bg-warning'
  return 'bg-success'
})

const resetLabel = computed(() => {
  const s = state.value?.secondsUntilReset
  if (s == null) return ''
  const days = Math.floor(s / 86400)
  const hours = Math.floor((s % 86400) / 3600)
  const minutes = Math.floor((s % 3600) / 60)
  if (days > 0) return `${days}d ${hours}h`
  if (hours > 0) return `${hours}h ${minutes}m`
  return `${Math.max(minutes, 1)}m`
})

async function fetchQuota(minLoadingMs = 0): Promise<void> {
  isLoading.value = true
  error.value = null
  const startedAt = Date.now()
  try {
    state.value = (await quotaService.find()) as QuotaStateResponse
  } catch (err) {
    error.value = err as Error
  } finally {
    const remaining = minLoadingMs - (Date.now() - startedAt)
    if (remaining > 0) await new Promise(resolve => setTimeout(resolve, remaining))
    isLoading.value = false
  }
}

function refresh(): void {
  if (isLoading.value || isCoolingDown.value) return
  isCoolingDown.value = true
  cooldownTimer = setTimeout(() => {
    isCoolingDown.value = false
  }, REFRESH_THROTTLE_MS)
  fetchQuota(MIN_LOADING_MS)
}

onMounted(fetchQuota)
onUnmounted(() => clearTimeout(cooldownTimer))
</script>

<i18n lang="json">
{
  "en": {
    "title": "Full-text access",
    "refresh": "Refresh",
    "notEnforced": "No full-text limit applies to your account.",
    "remaining": "<span class='number'>{n}</span> <span class='text-muted'>unique content items with full text still available</span>",
    "description": "This applies to transcript access via CSV export or the Datalab. ",
    "resetsIn": "<span class='text-muted'>Resets in</span> <span class='number'>{time}</span>",
    "actions": {
      "refresh": "Refresh",
      "loading": "Loading…",
      "updated": "Up to date"
    }
  }
}
</i18n>

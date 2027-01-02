import { computed, ref } from 'vue'
import { userChangePlanRequest as userChangePlanRequestService } from '@/services'
import type { UserChangePlanRequest } from '@/services/types'

/** The latest request of the signed-in user to change their plan. */
export function useUserPlanRequest() {
  const planRequest = ref<UserChangePlanRequest | null>(null)
  const isLoading = ref(false)
  const error = ref<unknown>(null)
  const isPending = computed(() => planRequest.value?.status === 'pending')

  /** Never rejects: a failed lookup sets `error` and counts as no request. */
  async function fetchPlanRequest() {
    isLoading.value = true
    error.value = null
    planRequest.value = null
    try {
      planRequest.value = await userChangePlanRequestService.find()
    } catch (err: any) {
      // 404: the user has not made a request
      if (err?.code !== 404) {
        error.value = err
        console.error('[useUserPlanRequest] Error fetching change plan request:', err)
      }
    } finally {
      isLoading.value = false
    }
  }

  return { planRequest, isPending, isLoading, error, fetchPlanRequest }
}

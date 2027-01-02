<template>
  <button
    class="btn btn-link small"
    @click="getSpecialMembershipAccess"
    :disabled="isLoading || isModalVisible"
  >
    <span v-if="isLoading">{{ $t('actions.loading') }}</span>
    <span v-else-if="isModalVisible">{{ $t('actions.loading') }}</span>
    <span v-else>{{ $t(props.access) }}</span>
  </button>

  <Teleport to="body">
    <InfoModal
      :isVisible="isModalVisible && !isSpecialMembershipsRequestsEnabled"
      @dismiss="handleModalDismiss"
      dialogClass="modal-md modal-dialog-centered"
      :modal-title="$t('specialMembershipRequestsDisabledTitle')"
    >
      <p class="m-0" v-html="$t('specialMembershipRequestsDisabled')"></p>
    </InfoModal>
    <InfoModal
      :isVisible="messageKey !== null"
      @dismiss="messageKey = null"
      dialogClass="modal-md modal-dialog-centered"
      :modal-title="$t('specialMembershipTitle')"
    >
      <p v-if="messageKey" class="m-0">{{ $t(messageKey) }}</p>
    </InfoModal>
    <SpecialMembershipRequestModal
      :isVisible="
        isSpecialMembershipsRequestsEnabled &&
        isModalVisible &&
        specialMembershipAccessItem !== null
      "
      :item="specialMembershipAccessItem"
      @dismiss="handleModalDismiss"
    />
  </Teleport>
</template>
<script setup lang="ts">
import { specialMembershipAccess as specialMembershipAccessService } from '@/services'
import { computed, ref } from 'vue'
import { SpecialMembershipAccess } from '@/services/types'
import SpecialMembershipRequestModal from './specialMembership/SpecialMembershipRequestModal.vue'
import { useFeaturesStore } from '@/stores/features'
import { useUserStore } from '@/stores/user'
import InfoModal from '@/components/InfoModal.vue'

export interface ContentItemAccessButtonProps {
  specialMembershipAccessBitPositions: number[]
  /** The access the user has, as shown by the access icons next to the button. */
  access?: 'none' | 'partial' | 'full'
}

const props = withDefaults(defineProps<ContentItemAccessButtonProps>(), {
  access: 'partial'
})
const isLoading = ref(false)
const isAccessChecked = ref(false)
const isModalVisible = ref(false)
const messageKey = ref<'membershipNotFound' | 'membershipError' | null>(null)
const specialMembershipAccessItem = ref<SpecialMembershipAccess | null>(null)

const userStore = useUserStore()
const featuresStore = useFeaturesStore()

const isLoggedIn = computed(() => !!userStore.userData)
const isSpecialMembershipsRequestsEnabled = computed(() => {
  if (!isLoggedIn.value) {
    return false
  }
  if (!featuresStore.features?.specialMemberships) {
    return false
  }
  return featuresStore.isSpecialMembershipRequestsEnabled
})

const handleModalDismiss = () => {
  console.info('[ContentItemAccessButton] Modal dismissed')
  isModalVisible.value = false
  isAccessChecked.value = true
}

const getSpecialMembershipAccess = async () => {
  console.info(
    '[ContentItemAccessButton] Requesting special membership access with bitmap positions:',
    props.specialMembershipAccessBitPositions
  )
  isLoading.value = true
  specialMembershipAccessService
    .find({
      query: {
        bitmapPositions: props.specialMembershipAccessBitPositions
      }
    })
    .then(response => {
      // Handle the response from the backend, e.g., show a success message or update the UI
      console.log(
        '[ContentItemAccessButton] Special membership access requested successfully:',
        response
      )
      if (Array.isArray(response.data) && response.data.length > 0) {
        isModalVisible.value = true
        specialMembershipAccessItem.value = response.data[0]
      } else {
        messageKey.value = 'membershipNotFound'
        console.warn(
          '[ContentItemAccessButton] No special membership access items found for the given bitmap positions.'
        )
      }
    })
    .catch(error => {
      messageKey.value = 'membershipError'
      console.error('[ContentItemAccessButton] Error requesting special membership access:', error)
    })
    .finally(() => {
      isLoading.value = false
      isAccessChecked.value = true
    })
}
</script>
<i18n lang="json">
{
  "en": {
    "none": "No access - apply for access",
    "partial": "Partial access - apply for full access",
    "full": "Full access - view special membership",
    "specialMembershipTitle": "Special membership",
    "membershipNotFound": "We could not find a special membership for this content.",
    "membershipError": "The special membership could not be loaded. Please try again later.",
    "specialMembershipRequestsDisabledTitle": "Special Membership Requests Disabled",
    "specialMembershipRequestsDisabled": "Special membership requests are temporarily unavailable while we work on this feature.<br/>For further assistance, please contact us at <a href='mailto:info{'@'}impresso-project.ch'>info{'@'}impresso-project.ch</a>."
  }
}
</i18n>

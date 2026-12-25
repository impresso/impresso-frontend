<template>
  <div class="ContentItemAccess d-flex gap-2 align-items-center">
    <ContentItemAccessDimensions
      :explore-granted="hasExploreAccess"
      :transcript-granted="hasTranscriptAccess"
      :facsimile-granted="hasFacsimileAccess"
      :accessDimensions="shownDimensions"
      compact
    >
    </ContentItemAccessDimensions>

    <template v-if="isSpecialMembershipsEnabled && contentItemRequiresSpecialMembershipAccess">
      <ContentItemAccessButton
        :access="shownAccess"
        :specialMembershipAccessBitPositions="
          normalizedContentItemSpecialMembershipBitmapBitsPositions
        "
      />
    </template>
    <template v-else-if="showPlanAccessInfo">
      <button class="btn btn-link small" @click="isPlanInfoModalVisible = true">
        {{ $t('noAccessPlan') }}
      </button>
      <Teleport to="body">
        <InfoModal
          :isVisible="isPlanInfoModalVisible"
          :modal-title="$t('planInfoModalTitle')"
          dialogClass="modal-md modal-dialog-centered"
          @dismiss="isPlanInfoModalVisible = false"
        >
          <p class="m-0">
            {{ $t('planInfoModalDescription') }}
          </p>
          <p v-if="featuresStore.isViewPlansEnabled" class="mt-3 mb-0">
            <LinkToModal :view="ViewChangePlanRequest" @click="isPlanInfoModalVisible = false">
              {{ $t('planInfoModalChangePlan') }}
            </LinkToModal>
          </p>
        </InfoModal>
      </Teleport>
    </template>
  </div>
</template>
<script setup lang="ts">
import { useFeaturesStore } from '@/stores/features'
import { useUserStore } from '@/stores/user'
import { computed, ref } from 'vue'
import ContentItemAccessButton from './ContentItemAccessButton.vue'
import ContentItemAccessDimensions from './ContentItemAccessDimensions.vue'
import InfoModal from './InfoModal.vue'
import LinkToModal from './LinkToModal.vue'
import { MaxPlanBitPosition, ViewChangePlanRequest } from '@/constants'
import {
  useContentItemAccess,
  type ContentItemAccessSource
} from '@/composables/useContentItemAccess'
import { bitmapToBitPositions } from '@/util/bigint'

const FullAccessLevel = 3
/** Icons shown when the parent does not choose them: the facsimile is left out. */
const DefaultAccessDimensions: Array<'explore' | 'transcript' | 'facsimile'> = [
  'explore',
  'transcript'
]

export interface ContentItemAccessProps {
  item: ContentItemAccessSource
  accessDimensions?: Array<'explore' | 'transcript' | 'facsimile'>
}

const props = defineProps<ContentItemAccessProps>()
const userStore = useUserStore()
const featuresStore = useFeaturesStore()
const {
  accessLevel,
  contentItemBitmapsAsBigInts,
  hasExploreAccess,
  hasTranscriptAccess,
  hasFacsimileAccess
} = useContentItemAccess(() => props.item)

const shownDimensions = computed(() => props.accessDimensions ?? DefaultAccessDimensions)
/** Summarises the access icons, so that the text of the button always agrees with them. */
const shownAccess = computed(() => {
  const granted = {
    explore: hasExploreAccess.value,
    transcript: hasTranscriptAccess.value,
    facsimile: hasFacsimileAccess.value
  }
  const count = shownDimensions.value.filter(dimension => granted[dimension]).length
  if (count === 0) return 'none'
  return count === shownDimensions.value.length ? 'full' : 'partial'
})

const isLoggedIn = computed(() => !!userStore.userData)
const isSpecialMembershipsEnabled = computed(() => {
  if (!isLoggedIn.value) {
    return false
  }
  return featuresStore.isSpecialMembershipsEnabled
})
/**
 * Computed property that extracts the positions of bits set to 1 in
 * the content item's access bitmaps (explore, transcript, facsimile).
 */
const contentItemBitmapBitsPositions = computed<number[]>(() => {
  const combinedBitmap =
    contentItemBitmapsAsBigInts.value.explore |
    contentItemBitmapsAsBigInts.value.transcript |
    (contentItemBitmapsAsBigInts.value.facsimile ?? 0n)
  return bitmapToBitPositions(combinedBitmap)
})
const normalizedContentItemSpecialMembershipBitmapBitsPositions = computed(() => {
  return contentItemBitmapBitsPositions.value.filter(pos => pos > MaxPlanBitPosition)
})

/**
 * Returns true if the given bitmap has any bit set above MaxPlanBitPosition,
 * i.e. it encodes a special-membership requirement rather than just a plan-level one.
 */
const exceedsMaxPlanBitPosition = (bitmap: bigint): boolean => {
  return bitmap >> BigInt(MaxPlanBitPosition + 1) > 0n
}

/**
 * Computed property that checks if the **contentItem** demands **special membership access**.
 * It doesn't check if the user has the required access.
 */
const contentItemRequiresSpecialMembershipAccess = computed<boolean>(() => {
  return (
    exceedsMaxPlanBitPosition(contentItemBitmapsAsBigInts.value.explore) ||
    exceedsMaxPlanBitPosition(contentItemBitmapsAsBigInts.value.transcript) ||
    exceedsMaxPlanBitPosition(contentItemBitmapsAsBigInts.value.facsimile ?? 0n)
  )
})

/**
 * True when the content item is protected by plan-level access, i.e. it has
 * any access bit set.
 */
const contentItemRequiresPlanLevelAccess = computed<boolean>(() => {
  return (
    contentItemBitmapsAsBigInts.value.explore > 0n ||
    contentItemBitmapsAsBigInts.value.transcript > 0n ||
    (contentItemBitmapsAsBigInts.value.facsimile ?? 0n) > 0n
  )
})

/** Show "no access" with an explanation when the user's plan does not grant full access. */
const showPlanAccessInfo = computed<boolean>(
  () =>
    isLoggedIn.value &&
    contentItemRequiresPlanLevelAccess.value &&
    !contentItemRequiresSpecialMembershipAccess.value &&
    accessLevel.value < FullAccessLevel
)
const isPlanInfoModalVisible = ref(false)

const accessTranslationKey = computed(() => {
  let key = 'no_access'
  if (accessLevel.value === FullAccessLevel) {
    key = 'full_access'
  }
  if (accessLevel.value === 0) {
    key = 'no_access'
  }
  if (hasExploreAccess.value && !hasFacsimileAccess.value && !hasTranscriptAccess.value) {
    key = 'explore'
  } else if (hasExploreAccess.value && !hasFacsimileAccess.value && hasTranscriptAccess.value) {
    key = 'explore_transcript'
  } else if (hasExploreAccess.value && hasFacsimileAccess.value && !hasTranscriptAccess.value) {
    key = 'explore_facsimile'
  }
  if (!userStore.userData) {
    key += '_guest'
  }
  return key
})

const accessDescriptionTranslationKey = computed(() => {
  return accessTranslationKey.value + '_description'
})
</script>
<i18n lang="json">
{
  "en": {
    "noAccessPlan": "No access",
    "planInfoModalTitle": "Access to this content item",
    "planInfoModalDescription": "Your current user plan does not give you full access to this content item. Access to this content depends on the plan you are subscribed to.",
    "planInfoModalChangePlan": "Request a change of plan",
    "full_access": "Web App & Datalab access",
    "full_access_description": "Your current user plan provides access to all elements of this content item - metadata, digital surrogate, semantic enrichments, and transcript - in the Web App. In the Datalab, you can access and export all elements except the digital surrogate.",
    "full_access_guest": "Web App access (Public Domain)",
    "full_access_guest_description": "You can view the complete content item (metadata, digital surrogate, semantic enrichments, and transcript) in the Web App. If you want to access this content in Datalab, please log in or create an account.",

    "no_access": "Annotation & semantic enrichment access",
    "no_access_description": "Your current user plan allows you to view only the metadata and semantic enrichments of this content item. You can also access and export them via the Web App (CSV export) and the Datalab (Impresso Python library).",
    "no_access_guest": "Annotation & semantic enrichment access",
    "no_access_guest_description": "You can view only the metadata and semantic enrichments of this content item. If you want to access this content in Datalab, please log in or create an account.",

    "explore": "Web App access only",
    "explore_description": "Your current user plan allows you to view the complete content item (metadata, digital surrogate, semantic enrichments, and transcript) in the Web App. However, via CSV export and the Datalab (Impresso Python library), you can access only its metadata and semantic enrichments.",
    "explore_guest": "Web App access only",
    "explore_guest_description": "You can view the complete content item (metadata, digital surrogate, semantic enrichments, and transcript) in the Web App. If you want to access this content in Datalab, please log in or create an account.",

    "explore_transcript": "Web App & transcript access",
    "explore_transcript_description": "Your current user plan allows you to view the complete content item (metadata, digital surrogate, semantic enrichments, and transcript) in the Web App. Additionally, you can access and export its metadata and transcript via CSV export and the Datalab (Impresso Python library). However, access to the digital surrogate is not included.",
    "explore_transcript_guest": "Web App & transcript access",
    "explore_transcript_guest_description": "You can view the complete content item (metadata, digital surrogate, semantic enrichments, and transcript) in the Web App. If you want to access this content in Datalab, please log in or create an account.",

    "explore_facsimile": "Web App & facsimile access",
    "explore_facsimile_description": "Your current user plan allows you to view the complete content item (metadata, digital surrogate, semantic enrichments, and transcript) in the Web App. You can view the facsimile in the Web App viewer and export metadata via CSV or the Datalab.",
    "explore_facsimile_guest": "Web App access",
    "explore_facsimile_guest_description": "You can view the complete content item (metadata, digital surrogate, semantic enrichments, and transcript) in the Web App. If you want to access this content in Datalab, please log in or create an account.",
    "other": "Limited Access",
    "other_description": "With your current user plan, you have partial access to this content item. In the Impresso Web App you can view the transcript and all metadata. You can export metadata via CSV or the API. Check the access badges for details about viewing the facsimile and exporting the transcript."
  }
}
</i18n>

<template>
  <div class="PlansContent">
    <LoadingBlock v-if="isLoading" />
    <section v-else>
      <div class="container">
        <div class="row my-3">
          {{ content }}
          <div class="mb-3">
            Explore the data available in the
            <LinkToModal class="text-decoration-underline d-inline" :view="ViewCorpusOverview"
              >Impresso Corpus Catalogue
            </LinkToModal>
            {{ ' ' }} for each plan.
            <InfoButton
              name="what-can-i-access-with-each-user-plan"
              class="ml-1"
              teleport
              open-in-new-tab
            />
          </div>
        </div>
      </div>
      <slot name="terms-of-use-status"></slot>
      <div class="PlansContent__table container bg-light">
        <div class="row position-sticky top-0 bg-light" style="z-index: 1">
          <div class="col-lg-2"></div>
          <div class="col py-3 d-flex align-items-end" v-for="plan in plans" :key="plan.id">
            <h2 class="m-0 font-size-inherit font-weight-bold">
              {{ plan.title }}
              <div
                v-if="userPlan === plan.id"
                class="badge d-block small-caps mt-2 shadow-sm bg-primary text-white"
              >
                current plan
              </div>
            </h2>
          </div>
          <div class="col-12">
            <div class="border-dark border-bottom" style="height: 1px"></div>
          </div>
        </div>
        <div class="row">
          <div class="col-lg-2"></div>
          <div class="col py-3" v-for="plan in plans" :key="plan.title">
            {{ plan.body }}
          </div>
        </div>
        <div class="row my-1">
          <div class="col-12">
            <div class="border-dark border-bottom" style="height: 1px"></div>
          </div>
        </div>
        <div class="row">
          <div class="col">
            <h3 class="font-size-inherit font-weight-medium mt-2">{{ $t('Requirements') }}</h3>
          </div>
        </div>
        <PlansLegend kind="requirements" />
        <div
          class="row PlansModal__hRow py-1"
          :key="requirementsLabels[key]"
          v-for="key in Object.keys(requirementsLabels)"
        >
          <div class="col-lg-2 small PlansModal__hRow__requirementsLabel">
            {{ requirementsLabels[key] }}
          </div>
          <div
            class="col-lg-2 py-3 d-flex align-items-center justify-content-center"
            v-for="plan in plans"
            :key="plan.id"
          >
            <template v-if="plan.requirements.includes(key)">
              <template v-if="key === values.RequirementToU">
                <Icon v-if="!acceptedTermsDate" name="warningCircle" :stroke-width="1.5" />
                <Icon v-else name="check" :stroke-width="1.5" />
              </template>
              <template v-else-if="key === values.RequirementImpressoAccount">
                <Icon v-if="userPlan !== values.PlanGuest" name="check" :stroke-width="1.5" />
                <Icon v-else name="warningCircle" />
              </template>
              <template v-else>
                <Icon name="warningCircle" />
              </template>
            </template>
            <!-- THis equals v-else-if="!plan.requirements.includes(key)" -->
            <template v-else>&mdash;</template>
          </div>
        </div>
        <div class="row my-1">
          <div class="col-12">
            <div class="border-dark border-bottom" style="height: 1px"></div>
          </div>
        </div>
        <div class="row">
          <div class="col">
            <div class="d-flex align-items-center gap-1 mt-2">
              <h3 class="font-size-inherit font-weight-medium m-0">Data Accessibility</h3>
              <InfoButton name="how-can-i-get-access" teleport open-in-new-tab />
            </div>
          </div>
          <div class="col d-flex" v-for="plan in plans" :key="plan.id">
            <div class="w-50 border-right very-small mt-2 text-center">Access</div>
            <div class="w-50 very-small mt-2 text-center">Export</div>
          </div>
        </div>
        <PlansLegend />
        <div class="row">
          <div class="col pt-1 mb-1">
            <h4 class="font-size-inherit mt-2">&rarr; Metadata</h4>
          </div>
        </div>
        <!-- DataFeatureMetadata -->
        <PlansModalFeatureRow
          :plans="plans"
          :label="dataFeatureLabels.metadata"
          :featureIds="[values.DataFeatureMetadata, values.ExportFeatureMetadata]"
          :iconLabels="planIconLabels"
          class="PlansModal__hRow"
        ></PlansModalFeatureRow>
        <div class="row">
          <div class="col pt-1 mb-1">
            <h4 class="font-size-inherit mt-2">&rarr; Semantic Enrichments</h4>
          </div>
        </div>
        <div
          v-for="([keyData, keyExport], index) in [
            [values.DataFeatureSemanticEnrichments, values.ExportFeatureSemanticEnrichments]
          ]"
          :key="index"
        >
          <PlansModalFeatureRow
            :plans="plans"
            :label="dataFeatureLabels[keyData]"
            :featureIds="[keyData, keyExport]"
            :iconLabels="planIconLabels"
            class="PlansModal__hRow mb-2"
          />
        </div>
        <div class="row">
          <div class="col pt-1 mb-1">
            <h4 class="font-size-inherit mt-2">&rarr; Public Data Domain</h4>
          </div>
        </div>
        <div
          v-for="([keyData, keyExport], index) in [
            [
              values.DataFeatureTranscriptsPublicDomain,
              values.ExportFeatureTranscriptsPublicDomain
            ],
            [values.DataFeatureImagesPublicDomain, values.ExportFeatureImagesPublicDomain],
            [values.DataFeatureFacsimilesPublicDomain, values.ExportFeatureFacsimilesPublicDomain],
            [values.DataFeatureAudioPublicDomain, values.ExportFeatureAudioPublicDomain]
          ]"
          :key="index"
        >
          <PlansModalFeatureRow
            :plans="plans"
            :label="dataFeatureLabels[keyData]"
            :featureIds="[keyData, keyExport]"
            :iconLabels="planIconLabels"
            class="PlansModal__hRow mb-2"
          />
        </div>
        <div class="row">
          <div class="col pt-1 mb-1">
            <h4 class="font-size-inherit mt-2">&rarr; Protected Data Domain</h4>
          </div>
        </div>
        <div
          v-for="([keyData, keyExport], index) in [
            [values.DataFeatureTranscripts, values.ExportFeatureTranscripts],
            [values.DataFeatureImages, values.ExportFeatureImages],
            [values.DataFeatureFacsimiles, values.ExportFeatureFacsimiles],
            [values.DataFeatureAudio, values.ExportFeatureAudio]
          ]"
          :key="index"
        >
          <PlansModalFeatureRow
            :plans="plans"
            :label="dataFeatureLabels[keyData]"
            :featureIds="[keyData, keyExport]"
            :iconLabels="planIconLabels"
            class="PlansModal__hRow mb-2"
          />
        </div>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import InfoButton from '@/components/base/InfoButton.vue'
import Icon from '../base/Icon.vue'
import PlansModalFeatureRow from './PlansModalFeatureRow.vue'
import type { Plan } from './PlansModalFeatureRow.vue'
import PlansLegend from './PlansLegend.vue'
import LoadingBlock from '../LoadingBlock.vue'
import LinkToModal from '../LinkToModal.vue'
import { PlansJsonUrl, ViewCorpusOverview } from '@/constants'
import { computed, ref, watch } from 'vue'
import axios from 'axios'
import { reducedTimeoutPromise } from '@/services/utils'

export interface PlansContentProps {
  /**
   * When true the plans JSON is fetched (once). Kept as a prop so the modal can
   * lazily load its content only when it is actually opened, while the standalone
   * page (which is always visible) fetches on mount.
   */
  isVisible?: boolean
  userPlan?: string
  acceptedTermsDate?: string | null
}

const props = withDefaults(defineProps<PlansContentProps>(), {
  isVisible: true
})

const fetchPlansResponse = ref<{
  data: {
    plans: {
      title: string
      icon: string
      id: string
      features: {
        ref: string
        icon?: string
      }[]
      requirements: string[]
      body: string
    }[]
    AvailablePlans: string[]
    DataFeatureLabels: Record<string, string>
    ExportFeatureLabels: Record<string, string>
    PlanIconLabels?: Record<string, string>
    GenericFeatureLabels: Record<string, string>
    RequirementsLabels: Record<string, string>
    values: Record<string, string>
    planContent: {
      excerpt: string
      body: string
    }
    features: string[]
  } | null
  status: 'idle' | 'loading' | 'success' | 'error'
}>({
  status: 'idle',
  data: null
})

const plans = computed<Plan[]>(() => fetchPlansResponse.value.data?.plans || [])
const content = computed<string>(() => {
  return (
    fetchPlansResponse.value.data?.planContent.body.replace(
      '[Impresso Corpus](/datalab/corpus-overview)',
      'Impresso Corpus'
    ) || ''
  )
})
const isLoading = computed<boolean>(
  () => fetchPlansResponse.value.status === 'loading' || fetchPlansResponse.value.status === 'idle'
)
const values = computed<Record<string, string>>(() => fetchPlansResponse.value.data?.values || {})
const dataFeatureLabels = computed<Record<string, string>>(
  () => fetchPlansResponse.value.data?.DataFeatureLabels || {}
)
const planIconLabels = computed<Record<string, string>>(
  () => fetchPlansResponse.value.data?.PlanIconLabels || {}
)
const requirementsLabels = computed<Record<string, string>>(
  () => fetchPlansResponse.value.data?.RequirementsLabels || {}
)

/**
 * Fetches the plans content from a JSON URL specified in the environment variables.
 *
 * Logs the URL being fetched from for debugging purposes.
 * Does nothing when the JSON URL is empty.
 * Sets the fetchPlansResponse to a loading state before making the request.
 *
 * Upon successful response, updates fetchPlansResponse with the fetched data and sets the status to 'success'.
 *
 * @async
 * @function fetchPlansContent
 * @returns {Promise<void>} A promise that resolves when the fetch operation is complete.
 */
const fetchPlansContent = async (): Promise<void> => {
  console.debug('[PlansContent] fetchPlansContent from JSON:', PlansJsonUrl)
  if (PlansJsonUrl.length === 0) {
    console.warn('[PlansContent] fetchPlansContent - VITE_PLANS_JSON_URL is empty. Aborting fetch.')
    return
  }
  fetchPlansResponse.value = { data: null, status: 'loading' }
  const [data] = await Promise.all([
    axios.get(PlansJsonUrl).then(response => {
      console.info('[PlansContent] fetchPlansContent success:', PlansJsonUrl)
      return response.data
    }),
    reducedTimeoutPromise({ ms: 500, service: 'getPlansJsonUrl', silent: true })
  ])
  fetchPlansResponse.value = { data, status: 'success' }
}

watch(
  () => props.isVisible,
  isVisible => {
    if (isVisible && fetchPlansResponse.value.status === 'idle') {
      console.debug('[PlansContent] isVisible changed to true, fetching plans content')
      fetchPlansContent()
    }
  },
  { immediate: true }
)
</script>

<style>
.PlansContent h2,
.PlansContent h3 {
  font-size: inherit;
}
/* Too narrow for all plans: keep the columns under their plan and scroll sideways. */
@media (max-width: 991.98px) {
  .PlansContent__table {
    max-width: 100%;
    /* The names of the plans stick to the top of this box, so it also scrolls vertically. */
    max-height: 80vh;
    max-height: 80dvh;
    overflow: auto;
  }

  .PlansContent__table > * {
    min-width: 860px;
  }

  /* The negative margins would make the nested rows wider than the others. */
  .PlansContent__table > .row,
  .PlansContent__table > * > .row {
    margin-right: 0;
    margin-left: 0;
  }

  .PlansContent__table .col-lg-2 {
    flex: 0 0 16.6667%;
    max-width: 16.6667%;
  }
}
.PlansContent svg.Icon_check {
  stroke: limegreen;
  fill: transparent;
}
.PlansContent svg.Icon_warningCircle {
  stroke: red;
  fill: transparent;
}
</style>

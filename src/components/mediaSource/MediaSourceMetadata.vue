<template>
  <div class="MediaSourceMetadata container-xxl" v-if="props.item">
    <div class="row" v-for="category in Categories" :key="category">
      <div class="col-12 position-sticky top-0 bg-light z-index-1 border-bottom py-2">
        <h3 class="font-weight-bold font-size-inherit text-capitalize m-0">
          {{ $t('category.' + category) }}
        </h3>
      </div>
      <div
        class="col-sm-12 col-md-6 col-lg-6 col-xl-3"
        v-for="(values, prop) in displayedProperties[category]"
        :key="prop"
      >
        <div class="py-2">
          <div class="MediaSourceMetadata__label font-weight-bold very-small mb-2">
            {{ $t('property.' + prop) }}
            <InfoButton
              v-if="prop === 'articleSegmentation'"
              :name="$t('property.articleSegmentation')"
              :defaultContent="$t('articleSegmentation.description')"
              placement="bottom"
              teleport
            />
          </div>
          <div class="MediaSourceMetadata__value border rounded px-2 bg-light d-inline-block">
            <div class="d-flex flex-wrap gap-3" v-if="prop === 'institutionLogos'">
              <img
                v-for="src in institutionLogosSrc"
                :key="src"
                :src="src"
                :style="{ maxHeight: '100px' }"
                class="logo d-block my-3"
              />
            </div>
            <template v-else-if="prop === 'articleSegmentation'">
              {{ $t(`articleSegmentation.${values[0]}`) }}
            </template>
            <template v-else>
              <div v-for="(value, i) in values" :key="i" v-html="urlsToHtml(value)"></div>
            </template>
          </div>
        </div>
      </div>
    </div>
    <div class="row mt-3 mb-5 border-top pt-3">
      <div class="col-12 text-right">
        <button
          class="btn btn-sm btn-outline-secondary"
          @click="downloadAsCSV"
          :title="$t('actions.downloadMetadataAsCSV')"
        >
          <Icon name="download" />
          <span>{{ $t('actions.downloadMetadataAsCSV') }}</span>
        </button>
      </div>
    </div>
  </div>
  <LoadingBlock v-else />
</template>
<script setup lang="ts">
import { MediaSource } from '@/models/generated/canonical'
import { computed } from 'vue'
import LoadingBlock from '../LoadingBlock.vue'
import InfoButton from '../base/InfoButton.vue'
import Icon from 'impresso-ui-components/components/Icon.vue'
import { getArticleSegmentation } from '@/logic/articleSegmentation'
import { urlsToHtml } from './utils'

export interface MediaSourceMetadataProps {
  item?: MediaSource
}

const props = defineProps<MediaSourceMetadataProps>()

const Categories = [
  'identity',
  'temporal',
  'geo',
  'specs',
  'historiography',
  'production',
  'resourceHolder'
] as const

const propertiesByCategories: Record<(typeof Categories)[number], string[]> = {
  identity: [
    'longTitle',
    'variantTitle',
    'otherTitle',
    'subtitle',
    'partnerUid',
    'description',
    'bibRecText',
    'topics'
  ],
  temporal: ['firstPubYear', 'lastPubYear', 'periodicity', 'formerPeriodicity'],
  geo: ['publicationPlace', 'countryCode', 'provinceCode', 'localGeographicOutreach'],
  specs: ['ocr', 'olr', 'asrFormat', 'ocrFormat'],
  historiography: ['dhsLink', 'wikipedia', 'additionalSources', 'bibRecLink'],
  production: ['founder', 'publisher', 'editor', 'printer'],
  resourceHolder: [
    'institutionNames',
    'institutionLinks',
    'institutionLogos',
    'provenanceId',
    'permalink',
    'institutionPortal'
  ]
}

const institutionLogosSrc = computed<string[]>(() => {
  const logos = props.item?.properties.find(prop => prop.id === 'institutionLogos')?.value

  if (!logos) {
    return []
  }
  const regex = /([\w-_ ])+\.(svg|png|jpg|jpeg|gif|bmp)/gi
  const images = logos.match(regex) ?? []

  return images.map((d, i) => `https://impresso-project.ch/assets/images/${d.trim()}`)
})

const mappedProperties = computed(() => {
  if (!props.item || !Array.isArray(props.item.properties)) {
    return {}
  }
  const categoryByProperty: Record<string, string> = Object.entries(propertiesByCategories).reduce(
    (acc, [key, propNames]: [string, string[]]) => {
      propNames.forEach(prop => {
        acc[prop] = key
      })
      return acc
    },
    {} as Record<string, string>
  )
  // fill the propertiesByCategories with the values from mediaSource.properties
  const mapped: Record<string, Record<string, string[]>> = {}
  props.item.properties.forEach(prop => {
    const category = categoryByProperty[prop.id] || 'uncategorized'
    if (!mapped[category]) {
      mapped[category] = {}
    }
    if (!mapped[category][prop.id]) {
      mapped[category][prop.id] = []
    }
    mapped[category][prop.id].push(prop.value)
  })
  return mapped
})

/** Article segmentation replaces the technical `olr`, which only the CSV file keeps. */
const displayedProperties = computed(() => {
  const { olr, ...specs } = mappedProperties.value.specs ?? {}
  const articleSegmentation = getArticleSegmentation(props.item)
  return {
    ...mappedProperties.value,
    specs: articleSegmentation ? { articleSegmentation: [articleSegmentation], ...specs } : specs
  }
})

const downloadAsCSV = () => {
  if (!props.item) return

  const rows: string[][] = [['Category', 'Property', 'Value']]

  Object.entries(mappedProperties.value).forEach(([category, properties]) => {
    Object.entries(properties).forEach(([property, values]) => {
      values.forEach((value, index) => {
        rows.push([
          index === 0 ? category : '',
          index === 0 ? property : '',
          value
        ])
      })
    })
  })

  const csv = rows
    .map(row =>
      row
        .map(cell => {
          // Escape quotes and wrap in quotes if contains comma, quote, or newline
          if (cell.includes(',') || cell.includes('"') || cell.includes('\n')) {
            return `"${cell.replace(/"/g, '""')}"`
          }
          return cell
        })
        .join(',')
    )
    .join('\n')

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const link = document.createElement('a')
  const url = URL.createObjectURL(blob)
  link.setAttribute('href', url)
  link.setAttribute('download', `${props.item?.id || 'media-source'}-metadata.csv`)
  link.style.visibility = 'hidden'
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
}
</script>
<style scoped>
.MediaSourceMetadata__label {
  display: flex;
  align-items: center;
  gap: 0.25rem;
}

/* The icon is higher than the text: without this, its value would be lower than the others. */
.MediaSourceMetadata__label :deep(.info-button-trigger) {
  margin-block: -0.5rem;
}

/* Long links wrap and logos shrink, so that a value never covers the next field. */
.MediaSourceMetadata__value {
  max-width: 100%;
  overflow-wrap: anywhere;
}

.MediaSourceMetadata__value .logo {
  max-width: 100%;
}
</style>
<i18n lang="json">
{
  "en": {
    "contentItemOverTime": "Content items over time",
    "category": {
      "identity": "Identity",
      "temporal": "Temporal",
      "geo": "Geographical",
      "specs": "Specifications",
      "historiography": "Historiography",
      "production": "Production",
      "resourceHolder": "Resource Holder"
    },
    "property": {
      "longTitle": "Long Title",
      "variantTitle": "Variant Title",
      "otherTitle": "Other Title",
      "subtitle": "Subtitle",
      "partnerUid": "Partner UID",
      "description": "Description",
      "bibRecText": "Bibliographical Record Text",
      "topics": "Topics",
      "firstPubYear": "First Publication Year",
      "lastPubYear": "Last Publication Year",
      "periodicity": "Periodicity",
      "formerPeriodicity": "Former Periodicity",
      "publicationPlace": "Publication Place",
      "countryCode": "Country Code",
      "provinceCode": "Province Code",
      "localGeographicOutreach": "Local Geographic Outreach",
      "ocr": "OCR",
      "articleSegmentation": "Article Segmentation",
      "asrFormat": "ASR Format",
      "ocrFormat": "OCR Format",
      "dhsLink": "DHS Link",
      "wikipedia": "Wikipedia",
      "additionalSources": "Additional Sources",
      "bibRecLink": "Bibliographical Record Link",
      "founder": "Founder",
      "publisher": "Publisher",
      "editor": "Editor",
      "printer": "Printer",
      "institutionNames": "Institution Names",
      "institutionLinks": "Institution Links",
      "institutionLogos": "Institution Logos",
      "provenanceId": "Provenance ID",
      "permalink": "Permalink",
      "institutionPortal": "Institution Portal"
    }
  }
}
</i18n>

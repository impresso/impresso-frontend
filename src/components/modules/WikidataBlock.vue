<template lang="html">
  <div class="wikidata-block">
    <div class="wikidata-head d-flex mb-2 align-items-center">
      <div class="images mr-2" v-if="preferredImage">
        <div class="image" :style="imageStyle(preferredImage)" />
      </div>
      <div class="labels small" v-if="item.wikidata">
        <strong v-if="!inEntityPanel">{{ title }}</strong>
        <div v-if="description">{{ description }}</div>
        <a v-if="geographicUrl" :href="geographicUrl" target="_blank" rel="noopener noreferrer">{{
          $t('viewMap')
        }}</a>
        <div v-if="item.wikidata.birthDate || item.wikidata.deathDate">
          <template v-for="(event, index) in lifeEvents" :key="event.kind">
            <span v-if="index"> – </span>
            <template v-if="event.place">
              <a
                :href="`https://www.wikidata.org/wiki/${event.id}`"
                target="_blank"
                rel="noopener noreferrer"
                >{{ event.place }}</a
              >,{{ ' ' }}
            </template>
            {{ event.year }}
          </template>
        </div>
      </div>
    </div>
    <div v-if="qid" class="resources small">
      <div class="small-caps mb-1">{{ $t('externalResources') }}</div>
      <div v-if="hdsId">
        <img src="@/assets/img/hds.ico" alt="" />
        {{ $t('dictionary') }}
        <a
          v-for="lang in ['de', 'fr', 'it']"
          :key="lang"
          :hreflang="lang"
          class="ml-1"
          :href="`https://hls-dhs-dss.ch/${lang}/articles/${hdsId}/`"
          target="_blank"
          rel="noopener noreferrer"
          >{{ lang.toUpperCase() }}</a
        >
      </div>
      <div v-if="articleUrl">
        <img src="@/assets/img/wikipedia.ico" alt="" />
        <a
          :href="articleUrl"
          :hreflang="item.wikidata.wikipedia.language"
          target="_blank"
          rel="noopener noreferrer"
          >Wikipedia ({{ item.wikidata.wikipedia.language.toUpperCase() }})</a
        >
      </div>
      <div>
        <img src="@/assets/img/wikidata.ico" alt="" />
        <a :href="`https://www.wikidata.org/wiki/${qid}`" target="_blank" rel="noopener noreferrer"
          >Wikidata ({{ qid }})</a
        >
      </div>
    </div>
    <slot />
  </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue'
import { getWikimediaRedirectFileUrl } from '@/util/wikimedia'

export default defineComponent({
  props: {
    item: {
      type: Object,
      required: true
    },
    inEntityPanel: Boolean,
    thumbnailSize: {
      type: Number,
      default: 50
    }
  },
  computed: {
    lifeEvents() {
      const data = this.item.wikidata
      return ['birth', 'death']
        .filter(kind => data[kind + 'Date'])
        .map(kind => {
          const place = data[kind + 'Place']
          return {
            kind,
            year: this.parseWkDate(data[kind + 'Date']),
            place: this.getTranslation(place?.labels),
            id: place?.id
          }
        })
    },
    qid() {
      const id = this.item.wikidata?.id || this.item.wikidataId
      return /^Q[1-9][0-9]*$/.test(id) ? id : null
    },
    hdsId() {
      const id = this.item.wikidata?.hdsId
      return /^[0-9]{6}$/.test(id) ? id : null
    },
    articleUrl() {
      const article = this.item.wikidata?.wikipedia
      if (!['en', 'fr', 'de'].includes(article?.language) || !article.title?.trim()) return null
      return `https://${article.language}.wikipedia.org/wiki/${encodeURIComponent(article.title.replaceAll(' ', '_'))}`
    },
    geographicUrl() {
      const { latitude, longitude } = this.item.wikidata?.coordinates ?? {}
      if (
        !Number.isFinite(latitude) ||
        !Number.isFinite(longitude) ||
        Math.abs(latitude) > 90 ||
        Math.abs(longitude) > 180
      )
        return null
      return `https://www.openstreetmap.org/?mlat=${latitude}&mlon=${longitude}#map=7/${latitude}/${longitude}`
    },
    preferredImage() {
      if (this.item?.wikidata?.images) {
        for (let i = 0, l = this.item.wikidata.images.length; i < l; i += 1) {
          if (this.item.wikidata.images[i].rank === 'preferred') {
            return this.item.wikidata.images[i]
          }
        }
        return this.item.wikidata.images[0]
      }
      return null
    },
    description() {
      return this.getTranslation(this.item.wikidata?.descriptions)
    },
    title() {
      return this.getTranslation(this.item.wikidata?.labels)
    }
  },
  methods: {
    imageStyle(image: { value: string }) {
      return {
        backgroundImage: `url("${this.getWikimediaUrl(image)}")`,
        height: `${this.thumbnailSize}px`,
        width: `${this.thumbnailSize}px`,
        borderRadius: `${this.thumbnailSize}px`,
        backgroundSize: 'cover'
      }
    },
    getWikimediaUrl(image: { value: string }) {
      return getWikimediaRedirectFileUrl(image.value, { width: this.thumbnailSize })
    },
    getTranslation(values?: Record<string, string | { value: string }>) {
      for (const lang of ['en', 'fr', 'de', 'it']) {
        const entry = values?.[lang]
        const text = typeof entry === 'string' ? entry : entry?.value
        if (text) return text
      }
      return ''
    },
    parseWkDate(wkDate: string) {
      let numYear = parseInt(wkDate.split('-')[0], 10)
      if (isNaN(numYear)) {
        numYear = parseInt(wkDate.split('-')[1], 10) * -1
      }
      return numYear
    }
  }
})
</script>

<style lang="scss" scoped>
.wikidata-block {
  .resources img {
    width: 1rem;
    height: 1rem;
    margin-right: 0.3rem;
  }
  .image {
    border: 1px solid;
  }
  &.bg-dark {
    color: #d8d8d8;
  }
  &.bg-dark strong {
    color: white;
  }
  &.bg-dark a {
    color: white;
  }
}
</style>
<i18n lang="json">
{
  "en": {
    "externalResources": "External resources",
    "dictionary": "Historical Dictionary of Switzerland",
    "viewMap": "View on map"
  }
}
</i18n>

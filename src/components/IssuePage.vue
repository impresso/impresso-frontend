<template>
  <i-layout id="IssuePage" class="bg-light" ref="issuePage">
    <i-layout-section
      width="350px"
      :stacked-label="$t('contentItemsInIssue')"
      :stacked-open="openPanel === 'items'"
      @update:stackedOpen="togglePanel('items', $event)"
    >
      <template v-slot:header>
        <div class="border-bottom border-tertiary">
          <b-tabs pills class="mx-2 pt-2">
            <template v-slot:tabs-end>
              <b-nav-item
                class="pl-2"
                @click="switchTab('toc')"
                :class="{ active: !isTabSearch }"
                active-class="none"
                >{{ $t('table_of_contents') }}</b-nav-item
              >
              <b-nav-item
                class="pl-2"
                @click="switchTab('search')"
                :class="{ active: isTabSearch }"
                active-class="none"
                >{{ $t('search_and_find') }}</b-nav-item
              >
            </template>
          </b-tabs>
          <div class="py-2 px-3">
            <div v-if="issue" class="mb-2">
              <span v-if="isTabSearch">
                <span
                  v-if="q.length"
                  v-html="
                    $t(
                      'numbers.articlesMatching',
                      {
                        n: $n(matchesTotalRows),
                        q
                      },
                      matchesTotalRows
                    )
                  "
                />
                <span v-else v-html="$t('numbers.articles', matchesTotalRows)" />
              </span>
              <span
                v-else
                class="small-caps"
                v-html="
                  $t('stats', {
                    countPages: issue.countPages,
                    countArticles: issue.countArticles
                  })
                "
              />
            </div>
            <div v-if="isTabSearch">
              <search-pills
                :filters="filters"
                @changed="handleFiltersChanged"
                :excluded-types="['hasTextContents', 'isFront', 'issue', 'newspaper']"
              />
              <div class="input-group">
                <b-form-input placeholder="search for ..." v-model.trim="q" v-on:change="search" />
              </div>
            </div>
          </div>
        </div>
      </template>
      <!--  ToC -->
      <table-of-contents
        v-if="!isTabSearch && isTocReady"
        ref="tableOfContents"
        :tableOfContents="issue"
        :page="page"
        :article="article"
        :articles="matchingArticles"
        v-on:click="gotoArticle"
      />

      <table-of-contents
        v-if="isTabSearch && isTocReady"
        :tableOfContents="issue"
        :page="page"
        :article="article"
        :articles="matchingArticles"
        flatten
        v-on:click="gotoArticle"
      />

      <div class="fixed-pagination-footer p-1 m-0 mb-2" v-if="isTabSearch">
        <pagination
          v-bind:currentPage="matchesCurrentPage"
          v-bind:perPage="matchesPerPage"
          v-bind:totalRows="matchesTotalRows"
          v-bind:showDescription="false"
          v-on:change="onInputPagination"
        />
      </div>
    </i-layout-section>
    <!--  page openseadragon or article -->
    <i-layout-section main>
      <template v-slot:header>
        <div class="border-bottom">
          <b-navbar type="light" variant="light" class="px-0 py-0 border-bottom">
            <section class="p-2 pl-3">
              <h3 v-if="issue" class="m-0">
                {{ issue.newspaper.name }} &mdash;
                <span class="date small">
                  {{ $d(issue.date, 'long') }}
                </span>
              </h3>
            </section>
            <b-navbar-nav v-if="issue" class="border">
              <!-- {{ currentPageIndex}} / {{issue.pages.length}} {{ page.num}} -->
              <b-button
                variant="light"
                size="sm"
                v-bind:disabled="currentPageIndex === 0"
                v-on:click="gotoPageIndex(currentPageIndex - 1)"
              >
                <div class="dripicons dripicons-media-previous pt-1"></div>
              </b-button>
              <div v-if="page" class="px-2 pt-1">{{ $t('pp', { pages: page.num }, 1) }}</div>
              <b-button
                variant="light"
                size="sm"
                v-bind:disabled="currentPageIndex + 1 === issue.pages.length"
                v-on:click="gotoPageIndex(currentPageIndex + 1)"
              >
                <div class="dripicons dripicons-media-next pt-1"></div>
              </b-button>
            </b-navbar-nav>
          </b-navbar>
          <b-navbar type="light" variant="light" class="px-0 py-0">
            <b-navbar-nav v-if="article" class="px-3 py-2 border-right">
              <div v-if="article">
                <span class="badge bg-accent-secondary text-clr-white">{{
                  $t(`buckets.type.${article.type}`)
                }}</span>
                <span class="badge">
                  <span class="small-caps" id="selected-article-language">{{
                    article.language
                  }}</span>
                  |
                  <span>{{ articlePages }}</span>
                  <div :title="$t(`buckets.language.${article.language}`)"></div>
                </span>
              </div>
            </b-navbar-nav>
            <b-navbar-nav v-if="article && article.type" class="px-3 py-2 border-right">
              <radio-group
                :modelValue="mode"
                @update:modelValue="mode = $event"
                :options="modeOptions"
                type="button"
              />
              <small>
                <info-button name="What-OCR" class="ml-2 mt-1 d-block" />
              </small>
            </b-navbar-nav>

            <b-navbar-nav class="py-2 px-3">
              <b-button
                v-show="mode === 'image'"
                class="mr-2"
                :variant="showOutlines !== '' ? 'primary' : 'outline-primary'"
                size="sm"
                @click="showOutlines = showOutlines === '' ? 'show-outlines' : ''"
              >
                <div class="d-flex flex-row align-items-center">
                  <div class="d-flex dripicons dripicons-preview mr-2" />
                  <div v-if="showOutlines">{{ $t('toggle_outlines_on') }}</div>
                  <div v-else>{{ $t('toggle_outlines_off') }}</div>
                </div>
              </b-button>
              <b-button
                :variant="isFullscreen ? 'primary' : 'outline-primary'"
                size="sm"
                @click="toggleFullscreen"
                class="mr-3"
              >
                <div class="d-flex flex-row align-items-center">
                  <div
                    class="mr-2 d-flex dripicons"
                    :class="{
                      'dripicons-contract': isFullscreen,
                      'dripicons-expand': !isFullscreen
                    }"
                  />
                  <div v-if="isFullscreen">{{ $t('toggle_fullscreen_on') }}</div>
                  <div v-else>{{ $t('toggle_fullscreen_off') }}</div>
                </div>
              </b-button>
            </b-navbar-nav>
          </b-navbar>
        </div>
      </template>
      <div class="d-flex h-100 justify-content-center" v-if="!isContentAvailable && issue">
        <div class="align-self-center">
          <p>{{ $t('errors.loggedInOnly') }}</p>
          <br />
          <b-button @click="handleLoginClick()" block size="sm" variant="outline-primary">{{
            $t('actions.login')
          }}</b-button>
        </div>
      </div>
      <open-seadragon-viewer
        :class="['bg-light', showOutlines]"
        v-show="isContentAvailable && mode === 'image'"
        v-bind:handler="handler"
      />
      <issue-viewer-text
        v-if="article && article.id && mode === 'text'"
        v-bind:article_id="article.id"
      />
    </i-layout-section>
    <i-layout-section
      v-if="issue"
      width="120px"
      class="border-left"
      :stacked-label="$t('pagesOfIssue')"
      :stacked-open="openPanel === 'pages'"
      @update:stackedOpen="togglePanel('pages', $event)"
    >
      <thumbnail-slider
        ref="thumbnailSlider"
        :bounds="bounds"
        :issue="issue"
        @click="gotoPage"
        :displayMode="mode"
        :page="page"
      />
    </i-layout-section>
  </i-layout>
</template>

<script>
import mitt from 'mitt'
import IssueViewerText from './modules/IssueViewerText.vue'
import OpenSeadragonViewer from './modules/OpenSeadragonViewer.vue'

import SearchPills from './SearchPills.vue'
import TableOfContents from './modules/TableOfContents.vue'
import ThumbnailSlider from './modules/ThumbnailSlider.vue'
import Pagination from './modules/Pagination.vue'
import InfoButton from './base/InfoButton.vue'
import { toCanonicalFilter, SupportedFiltersByContext } from '../logic/filters'
import { mapSearchQuery } from '@/logic/queryParams'
import RadioGroup from '@/components/layout/RadioGroup.vue'
import { mapStores } from 'pinia'
import { useEntitiesStore } from '@/stores/entities'
import { useIssueStore } from '@/stores/issue'
import { useUserStore } from '@/stores/user'
import { contentItems as contentItemsService } from '@/services'
import Article from '@/models/Article'
import { renderMetaTags } from '@/plugins/MetaTags'

export default {
  data: () => ({
    tab: 'toc',
    // Narrow screens: only one of the side sections is open, to leave room for the page.
    openPanel: null,
    handler: mitt(),
    bounds: {},
    // issue: null,
    page: null,
    article: null,
    applyCurrentSearchFilters: false,
    currentPageIndex: -1,
    pagesIndex: {},
    isTocLoaded: false,
    isSearchLoaded: false,
    isMarginaliaLoaded: false,
    isMarginaliaUpdated: false,
    isLoaded: false,
    isDragging: false,
    q: '',
    isFullscreen: false,
    // matching articles
    matchesTotalRows: 0,
    matchesPerPage: 10,
    matchesCurrentPage: 1,
    // marginalia
    pageTopics: [],
    pagePersons: [],
    pageLocations: [],
    //
    matches: [],
    tocArticles: [],
    issueFilters: []
  }),
  created() {
    window.addEventListener('fullscreenchange', this.fullscreenChange)
    window.addEventListener('keydown', this.keyDown)
  },
  unmounted() {
    window.removeEventListener('fullscreenchange', this.fullscreenChange)
    window.removeEventListener('keydown', this.keyDown)
  },
  computed: {
    ...mapStores(useEntitiesStore, useIssueStore, useUserStore),
    modeOptions() {
      return [
        { value: 'image', text: this.$t('facsimileView'), iconName: 'image' },
        {
          value: 'text',
          text: this.$t('closeReadingView'),
          iconName: 'align-left',
          disabled: !this.article
        }
      ]
    },
    searchQuery: mapSearchQuery(),
    currentSearchFilters() {
      // this page always adds the filter for its own issue
      return this.searchQuery.filters.filter(
        ({ type }) => type !== 'issue' && SupportedFiltersByContext.search.includes(type)
      )
    },
    isContentAvailable() {
      if (this.issue) {
        if (this.issue.accessRights === 'OpenPublic') {
          return true
        } else if (this.currentUser && this.currentUser.isActive) {
          return true
        }
      }
      return false
    },
    currentUser() {
      return this.userStore.user
    },
    issue() {
      return this.issueStore.issue
    },
    isTocReady() {
      return this.issue && this.page && this.isTocLoaded
    },
    isTabSearch() {
      return this.tab === 'search'
    },
    matchingArticles() {
      if (!this.isTocReady) {
        return []
      }

      const matchesIds = this.matches.map(d => d.id)
      const results = []

      this.issue.articles.forEach(article => {
        const idx = matchesIds.indexOf(article.id)
        if (idx !== -1) {
          results.push({
            ...article,
            matches: this.matches[idx].matches
          })
        }
      })
      return results
    },
    articlePages() {
      if (!this.article || !this.article.pages) {
        return ''
      }
      return this.$t(
        'pp',
        {
          pages: this.article.pages.map(d => d.num).join(',')
        },
        this.article.nbPages
      )
    },
    mode: {
      get() {
        // no article°id? image without a doubt
        return this.$route.params.article_id ? this.issueStore.viewerMode : 'image'
      },
      set(mode) {
        this.issueStore.updateViewerMode(mode)
        this.init()
      }
    },
    showOutlines: {
      get() {
        return this.issueStore.showOutlines
      },
      set(showOutlines) {
        this.issueStore.updateOutlines(showOutlines)
      }
    },
    filters: {
      get() {
        const filters = [...this.issueFilters]
        if (this.issue != null) {
          filters.push({
            type: 'issue',
            q: this.issue.id
          })
        }
        return filters
      },
      set(filters) {
        this.issueFilters = filters.filter(({ type }) => type !== 'issue')
      }
    }
  },
  methods: {
    /** The lists load while they are hidden on narrow screens, so show the current page on opening. */
    async togglePanel(panel, isOpen) {
      this.openPanel = isOpen ? panel : null
      if (!isOpen) return
      await this.$nextTick()
      if (panel === 'items') {
        this.$refs.tableOfContents?.scrollToActivePage()
      } else {
        this.$refs.thumbnailSlider?.$el
          .querySelector('.tile.active')
          ?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
      }
    },
    async init() {
      this.issueFilters = [...this.currentSearchFilters]

      if (this.$route.query.tab === 'search') {
        this.tab = 'search'
      } else {
        this.tab = 'toc'
      }
      if (!this.issue || this.issue.id !== this.$route.params.issue_id) {
        await this.loadIssue({
          id: this.$route.params.issue_id
        })
        this.isTocLoaded = false
      }
      // then let's load a page: if there's none, let's take the first one (cover)
      let pageId
      if (this.$route.params.page_id) {
        pageId = this.$route.params.page_id
      } else {
        pageId = this.issue.cover
      }

      if (!this.page || this.page.id !== pageId) {
        this.page = await this.loadPage({
          id: pageId
        })
        this.currentPageIndex = this.issue.pages.findIndex(p => p.id === this.page.id)

        // we reset the handler here. Why?
        await this.resetHandler()
        // we dispatch the gotoPage to change page in openseadragon
        this.handler.emit('dispatch', viewer => {
          viewer.goToPage(this.currentPageIndex)
        })
        // force reload fo marginalia, page changed.
        this.isMarginaliaLoaded = false
        this.isMarginaliaUpdated = false
      }
      // if there's a specific article, let's load it
      if (this.$route.params.article_id) {
        if (!this.article || this.article.id !== this.$route.params.article_id) {
          this.article = await this.loadArticle({
            id: this.$route.params.article_id
          })
        }
      } else if (this.article) {
        // unload current article
        this.article = null
      }

      if (this.article) {
        // select article using the article id
        this.selectArticle()
      }

      if (this.$route.params.image_id) {
        console.warn('WIP!')
      }

      if (!this.isTocLoaded) {
        await this.loadToC()
      }

      // get article properties from toc
      // if (this.mode !== 'text' && !this.article) {
      //   const selectedArticle = this.tocArticles.find(d => d.id === this.article.id);
      //   if (selectedArticle) {
      //     this.article = selectedArticle;
      //   }
      // }
      // refresh metadata according the current route
      this.renderMetaTags()

      if (!this.isSearchLoaded) {
        await this.search()
      }

      if (!this.isMarginaliaLoaded) {
        await this.loadMarginalia()
      }
    },
    handleLoginClick() {
      this.$router.push({ name: 'login' })
    },
    renderMetaTags() {
      let tags = {}
      const titleParts = [this.issue.newspaper.name, this.$d(this.issue.date, 'short')]

      if (this.$route.name === 'article') {
        titleParts.unshift(this.article.id)
        tags = {
          dc: {
            'DC.title': this.article.title,
            'DC.type': 'newspaperArticle',
            'DC.identifier': this.article.id,
            'DC.rights': 'copyright',
            'DC.language': this.article.language,
            'DC.publication': 'impresso',
            'DC.isPartOf': this.issue.newspaper.name,
            'DCTERMS.issued': this.issue.date.toISOString().split('T').shift(),
            'DCTERMS.publisher': this.issue.newspaper.name
          },
          og: {
            'og:site_name': this.issue.newspaper.name
          },
          meta: {
            citation_newspaper_title: this.issue.newspaper.name,
            description: this.article.excerpt
          }
        }
      }

      renderMetaTags({
        title: titleParts.join(' · '),
        ...tags,
        updateZotero: true
      })
    },
    switchTab(tab) {
      // swith tab query params leaving the other untouched
      console.info('switch tab to:', tab)
      this.$router.push({
        name: this.$route.name,
        params: this.$route.params,
        query: {
          tab
        }
      })
    },
    updateMarginalia() {
      console.info('Update page marginalia')
      const listMapper = () => d => `<li>${d.item.htmlExcerpt || d.item.name} (${d.count})</li>`
      const sectionFormatter = (items, type) =>
        [
          '<section><h4 class="small-caps border-bottom">',
          this.$t(`label.${type}.title`, items.length),
          '</h4><ul>',
          items.map(listMapper(type)).join(''),
          '</ul></section>'
        ].join('')
      this.marginaliaLeft.innerHTML = sectionFormatter(this.pageTopics, 'topic')
      this.marginaliaRight.innerHTML = [
        sectionFormatter(this.pagePersons, 'person'),
        sectionFormatter(this.pageLocations, 'location')
      ].join('')
      this.isMarginaliaUpdated = true
    },
    resetHandler() {
      const self = this
      self.isLoaded = false
      this.handler.emit('destroy')
      this.handler.emit('init', {
        sequenceMode: true,
        showSequenceControl: false,
        initialPage: 0,
        tileSources: this.issue.pages.map(d => d.iiif),
        defaultZoomLevel: 0,
        minZoomImageRatio: 0.5,
        gestureSettingsMouse: {
          clickToZoom: false,
          dblClickToZoom: true
        },
        visibilityRatio: 0.5
      })
      this.handler.emit('dispatch', viewer => {
        viewer.addHandler('animation', () => {
          this.bounds = viewer.viewport.getBoundsNoRotate()
        })

        viewer.addHandler('update-viewport', () => {
          this.bounds = viewer.viewport.getBoundsNoRotate()
        })

        viewer.addHandler('canvas-drag', () => {
          this.isDragging = true
        })

        viewer.addHandler('canvas-drag-end', () => {
          window.setTimeout(() => {
            this.isDragging = false
          }, 100)
        })

        viewer.addHandler('tile-loaded', () => {
          if (self.isLoaded) {
            // skip
            return
          }
          console.info('OS Viewer @tile-loaded, n. of articles:', self.page.articles.length)
          self.isLoaded = true
          // create or reset marginalia left
          self.marginaliaLeft = window.document.createElement('div')
          self.marginaliaLeft.setAttribute('class', 'marginalia left')
          viewer.addOverlay(
            self.marginaliaLeft,
            viewer.viewport.imageToViewportRectangle(-4000, 0, 4000, 10000)
          )
          // create or reset marginalia right
          self.marginaliaRight = window.document.createElement('div')
          self.marginaliaRight.setAttribute('class', 'marginalia right')
          viewer.addOverlay(
            self.marginaliaRight,
            viewer.viewport.imageToViewportRectangle(
              viewer.world.getItemAt(0).getContentSize().x,
              0,
              4000,
              10000
            )
          )
          if (self.isMarginaliaLoaded) {
            self.updateMarginalia()
          }

          self.page.articles.forEach(article => {
            // regions
            // debugger;
            article.regions.forEach(region => {
              const overlay = window.document.createElement('div')

              overlay.setAttribute('class', 'overlay-region')
              overlay.dataset.articleId = article.id

              // selected article regions
              // if (article.id === this.$route.params.article_id) {
              //   this.$router.push({
              //     name: 'article',
              //     params: {
              //       article_id: this.$route.params.article_id,
              //     },
              //   });
              // }

              overlay.addEventListener('mouseenter', event => {
                const articleId = event.target.dataset.articleId

                event.target.parentNode
                  .querySelectorAll(`[data-article-id=${articleId}]`)
                  .forEach(item => {
                    item.classList.add('selected')
                  })
              })

              overlay.addEventListener('click', event => {
                if (this.isDragging === false || this.isDragging === undefined) {
                  const articleId = event.target.dataset.articleId

                  this.$router.push({
                    name: 'article',
                    params: {
                      article_id: articleId
                    }
                  })
                }
              })

              overlay.addEventListener('mouseleave', event => {
                const articleId = event.target.dataset.articleId

                event.target.parentNode
                  .querySelectorAll(`[data-article-id=${articleId}]`)
                  .forEach(item => {
                    item.classList.remove('selected')
                  })
              })

              const rect = viewer.viewport.imageToViewportRectangle(
                region.coords.x,
                region.coords.y,
                region.coords.w,
                region.coords.h
              )
              viewer.addOverlay(overlay, rect)
            })
            // matches
            article.matches.forEach(match => {
              // console.log('match', match);
              if (match.pageId === article.pages[0]?.id) {
                const overlay = {
                  x: match.coords[0],
                  y: match.coords[1],
                  w: match.coords[2],
                  h: match.coords[3],
                  class: 'overlay-match'
                }
                this.handler.emit('add-overlay', overlay)
              }
            })
          })
          if (this.article) {
            this.selectArticle()
          }
        })
      })
    },
    loadIssue({ id }) {
      // console.info('...loading issue', id);
      return this.issueStore.loadIssue(id)
    },
    loadPage({ id }) {
      // console.info('...loading page', id);
      return this.issueStore.loadPage(id)
    },
    loadPageTopics({ id }) {
      // console.info('...loading marginalia topics', id);
      return this.entitiesStore.loadPageTopics(id)
    },
    loadPageEntities({ id }) {
      // console.info('...loading marginalia named entities', id);
      return this.entitiesStore.loadPageEntities(id)
    },
    loadArticle({ id }) {
      // console.info('...loading article', id);
      return this.issueStore.loadArticle(id)
    },
    loadToC() {
      // console.info('...loading ToC', this.issue.id);
      return this.issueStore.loadTableOfContents().then(articles => {
        this.tocArticles = articles
        this.isTocLoaded = true
      })
    },
    loadMarginalia() {
      // console.info('...loading marginalia:', this.page.id);
      return Promise.all([
        this.loadPageTopics({ id: this.page.id }),
        this.loadPageEntities({ id: this.page.id })
      ]).then(([topicFacet, [locationFacet, personFacet]]) => {
        this.isMarginaliaLoaded = true
        this.pageTopics = topicFacet.buckets
        this.pageLocations = locationFacet.buckets
        this.pagePersons = personFacet.buckets
        if (this.isLoaded) {
          this.updateMarginalia()
        }
      })
    },
    handleFiltersChanged(filters) {
      this.issueFilters = filters.slice(0, filters.length - 1)
      this.search()
    },
    onInputPagination(page) {
      this.matchesCurrentPage = page
      this.search()
    },
    search() {
      const filters = [...this.filters]
      if (this.q.length > 0) {
        filters.push({
          type: 'string',
          q: this.q
        })
      }

      if (!filters.length) {
        // console.info('-> search() skip, q is empty.');
        return
      }

      const query = {
        filters: filters.map(toCanonicalFilter),
        // facets: [],
        // group_by: 'raw',
        page: (this.matchesCurrentPage - 1) * 12,
        limit: 12,
        order_by: 'id'
      }

      contentItemsService
        .find({
          query
        })
        .then(res => {
          // if (query.groupBy === 'articles') {
          res.data = res.data.map(result => Article.fromContentItem(result))
          // }
          return res
        })
        .then(result => {
          this.isSearchLoaded = true
          this.matches = result.data
          this.matchesTotalRows = result.total
          // console.info('-> search() success for q:', this.q);
        })
    },
    selectArticle() {
      const self = this
      this.handler.emit('dispatch', viewer => {
        viewer.overlaysContainer.querySelectorAll('div').forEach(overlay => {
          if (self.article && overlay.dataset.articleId === self.article.id) {
            overlay.classList.add('active')
          } else {
            overlay.classList.remove('active')
          }
        })
      })
    },
    gotoPageIndex(idx) {
      const page = this.issue.pages[idx]
      if (page) {
        this.gotoPage(page)
      }
    },
    gotoPage(page) {
      this.$router.push({
        name: 'page',
        params: {
          issue_id: this.issue.id,
          page_id: page.id
        }
      })
    },
    gotoArticle({ article }) {
      console.info('gotoArticle:', article.id)
      this.$router.push({
        name: 'article',
        params: {
          issue_id: this.issue.id,
          article_id: article.id,
          page_id: article.pages[0]?.id
        },
        query: {
          tab: this.tab
        }
      })
    },
    keyDown(e) {
      switch (e.key) {
        case 'ArrowLeft':
        case 'ArrowUp':
          e.preventDefault()
          this.gotoPageIndex(this.currentPageIndex - 1)
          break
        case 'ArrowRight':
        case 'ArrowDown':
          e.preventDefault()
          this.gotoPageIndex(this.currentPageIndex + 1)
          break
        default:
          break
      }
    },
    fullscreenChange() {
      this.isFullscreen = !this.isFullscreen
    },
    toggleFullscreen() {
      if (!document.fullscreenElement) {
        this.$refs.issuePage.$el
          .requestFullscreen()
          .then(() => {})
          .catch(err => {
            console.info(
              `Error attempting to enable full-screen mode: ${err.message} (${err.name})`
            )
          })
      } else {
        document.exitFullscreen()
      }
    }
  },
  components: {
    OpenSeadragonViewer,
    IssueViewerText,
    ThumbnailSlider,
    TableOfContents,
    SearchPills,
    Pagination,
    InfoButton,
    RadioGroup
  },
  watch: {
    $route: {
      immediate: true,
      handler({ name, params, query }) {
        console.info('@$route changed:', name, params, query)
        this.init()
      }
    }
  }
}
</script>

<style lang="scss">
@use '@/assets/legacy/bootstrap-impresso-theme-variables.scss' as *;

div.marginalia {
  // background: $clr-accent;
  // border: 2px solid black;
  section {
    max-width: 200px;
    font-size: 80%;
    color: #626e7a;
  }
  &.left {
    padding-right: 1em;
    text-align: right;
  }
  &.left section {
    position: absolute;
    right: 1em;
  }
  h4 {
    font-weight: bold;
    padding-bottom: 1rem;
  }
  &.right {
    padding-left: 1em;
    text-align: left;
  }
  ul {
    list-style: none;
    padding: 0.5em 0;
  }
}

// The open list of pages leaves room for the title and the page above it.
@media (max-width: 767.98px) {
  #IssuePage > .i-layout-section.stacked-open:last-child {
    max-height: 40%;
  }
}

@supports (mix-blend-mode: multiply) {
  div.overlay-region {
    mix-blend-mode: multiply;
  }
}
</style>

<i18n lang="json">
{
  "en": {
    "pagesOfIssue": "Pages of this issue",
    "contentItemsInIssue": "Content items in this issue",
    "stats": "<b>{countArticles}</b> articles in <b>{countPages}</b> pages",
    "label_display": "Display as",
    "table_of_contents": "table of contents",
    "search_and_find": "search in issue",
    "toggle_fullscreen_on": "Fullscreen: on",
    "toggle_outlines_on": "outlines: on",
    "toggle_fullscreen_off": "Fullscreen: off",
    "toggle_outlines_off": "Outlines: off",
    "facsimileView": "Facsimile",
    "closeReadingView": "Transcript"
  },
  "nl": {
    "label_display": "Toon als",
    "table_of_contents": "Inhoudsopgave"
  }
}
</i18n>

import { createRouter, createWebHistory } from 'vue-router'
import * as services from '@/services'
import HomePage2020 from '@/components/HomePage2020.vue'
import FaqPage from '@/pages/FaqPage.vue'
import IssuePage from '@/components/IssuePage.vue'
import UserLoginPage from '@/components/UserLoginPage.vue'
import TestPage from '@/components/TestPage.vue'
import NewspapersExplorerPage from '@/components/NewspapersExplorerPage.vue'
import NewspapersDetailPage from '@/components/NewspapersDetailPage.vue'
import EntitiesTemporaryPage from '@/components/EntitiesTemporaryPage.vue'
import EntitiesDetailPage from '@/components/EntitiesDetailPage.vue'

import TopicsExplorerPage from '@/components/TopicsExplorerPage.vue'
import PowerUserVisualisation from '@/pages/PowerUserVisualisation.vue'

import IssueViewerPage from '@/pages/IssueViewerPage.vue'
import { getShortArticleId } from '@/logic/ids'
import { useUserStore } from '@/stores/user'
import { useViewsStore } from '@/stores/views'
import { useNotificationsStore } from '@/stores/notifications'
import { AnalyticsObject } from '@/plugins/analytics'
import { Views, ViewUserCollectionDisabled, WebAppBaseUrl } from '@/constants'
import { useFeaturesStore } from '@/stores/features'
import { Routes } from '@/router/routes'

console.debug('[router] Router with BASE_URL set to:', WebAppBaseUrl)

const router = createRouter({
  history: createWebHistory(WebAppBaseUrl),
  scrollBehavior(to, from, savedPosition) {
    if (savedPosition) {
      return savedPosition
    }
    if (to.hash) {
      const el = document.querySelector('div#app-content')
      // console.log('---', el.scrollLeft, el.scrollTop);
      const rect = el?.getBoundingClientRect()
      const ela = document.querySelector(to.hash)
      const recta = ela?.getBoundingClientRect()
      if (el && rect && ela && recta) {
        el.scrollTop = recta.top - rect.top - 10
      }
    }
    return {}
  },
  routes: [
    {
      path: '',
      name: 'home',
      component: HomePage2020,
      meta: {
        requiresAuth: false
      }
    },

    {
      path: '/search/ngrams',
      name: 'searchNgrams',
      component: () => import('@/pages/SearchNgrams.vue'),
      meta: {
        requiresAuth: false
      }
    },
    {
      path: '/search/radio',
      name: 'searchRadio',
      component: () => import('@/pages/SearchRadio.vue'),
      meta: {
        requiresAuth: false
      }
    },
    {
      path: '/docs',
      alias: '/faq',
      name: 'faq',
      component: FaqPage,
      meta: {
        requiresAuth: false
      }
    },

    {
      path: '/search',
      name: 'search',
      component: () => import('@/pages/Search.vue'),
      meta: {
        requiresAuth: false
      }
    },
    {
      path: '/search/images',
      name: 'searchImages',
      component: () => import('@/pages/SearchImages.vue'),
      meta: {
        requiresAuth: false
      }
    },
    {
      path: Routes.viewImage.path,
      name: Routes.viewImage.name,
      component: () => import('@/pages/ViewImage.vue'),
      meta: {
        requiresAuth: false
      },
      children: [
        {
          name: Routes.viewImage.children.facsimile.name,
          path: Routes.viewImage.children.facsimile.path,
          component: () => import('@/components/images/ImageContentItemFacsimile.vue')
        },
        {
          name: Routes.viewImage.children.citeAs.name,
          path: Routes.viewImage.children.citeAs.path,
          component: () => import('@/components/images/ImageContentItemCiteAs.vue')
        },
        {
          name: Routes.viewImage.children.similarItems.name,
          path: Routes.viewImage.children.similarItems.path,
          component: () => import('@/components/images/ImageContentItemSimilarItems.vue')
        }
      ]
    },
    {
      path: '/helpers/filters',
      name: 'filtersParser',
      component: () => import('@/pages/FilterParserPage.vue'),
      meta: {
        requiresAuth: false
      }
    },
    {
      path: '/user/login',
      name: 'login',
      component: UserLoginPage,
      meta: {
        realm: 'user',
        requiresAuth: false
      }
    },
    {
      path: '/user/logout',
      name: 'logout',
      component: UserLoginPage,
      beforeEnter: () => {
        const userStore = useUserStore()
        userStore.logout().then(
          () => {},
          err => {
            console.error(err)
            // what was supposed to be `this`?
            // this.error = this.$t(err.message)
          }
        )
      },
      meta: {
        realm: 'user',
        requiresAuth: false
      }
    },
    {
      path: '/user',
      name: 'user',
      component: () => import('@/pages/User.vue'),
      meta: {
        realm: 'user',
        requiresAuth: true
      }
    },
    {
      path: '/user/register',
      name: 'register',
      component: () => import('@/pages/UserRegister.vue'),
      beforeEnter: (to, from, next) => {
        const userStore = useUserStore()
        if (userStore.userData) {
          next({ name: 'home' })
        } else {
          next()
        }
      },
      meta: {
        realm: 'user',
        requiresAuth: false
      }
    },
    {
      path: '/password-reset',
      name: 'passwordReset',
      component: () => import('@/pages/PasswordReset.vue'),
      meta: {
        realm: 'user',
        requiresAuth: false
      }
    },
    {
      path: '/password-reset/:token',
      name: 'PasswordChange',
      component: () => import('@/pages/PasswordChange.vue'),
      meta: {
        realm: 'user',
        requiresAuth: false
      }
    },
    {
      path: '/password-reset-sent',
      name: 'passwordResetSent',
      component: () => import('@/pages/PasswordResetSent.vue'),
      meta: {
        realm: 'user',
        requiresAuth: false
      }
    },
    {
      path: Routes.emailVerification.path,
      name: Routes.emailVerification.name,
      component: () => import('@/pages/EmailVerification.vue'),
      meta: {
        requiresAuth: false
      }
    },
    {
      path: Routes.emailVerificationSuccess.path,
      name: Routes.emailVerificationSuccess.name,
      component: () => import('@/pages/EmailVerificationSuccess.vue'),
      meta: {
        requiresAuth: false
      }
    },
    {
      path: Routes.plans.path,
      name: Routes.plans.name,
      component: () => import('@/pages/Plans.vue'),
      meta: {
        requiresAuth: false
      }
    },
    {
      path: '/collections',
      component: () => import('@/pages/Collections.vue'),
      meta: {
        requiresFeature: 'isUserCollectionEnabled'
      },
      children: [
        {
          path: '',
          component: () => import('@/components/CollectionExplorerPage.vue'),
          name: 'collections',
          meta: {
            requiresAuth: true,
            realm: 'user'
          }
        },
        {
          path: ':collection_id',
          component: () => import('@/components/CollectionDetailPage.vue'),
          name: 'collection',
          meta: {
            requiresAuth: true,
            realm: 'user'
          }
        }
      ]
    },
    {
      path: Routes.issuePage.path,
      component: () => import('@/pages/IssuePage.vue'),
      name: Routes.issuePage.name,
      props: true,
      meta: {
        requiresAuth: false,
        realm: 'issueviewer'
      },
      children: [
        {
          path: '',
          redirect: { name: Routes.issuePage.children.overview.name }
        },
        {
          path: Routes.issuePage.children.viewer.path,
          name: Routes.issuePage.children.viewer.name,
          component: () => import('@/components/issue/IssueViewer.vue')
        },
        {
          path: Routes.issuePage.children.overview.path,
          name: Routes.issuePage.children.overview.name,
          component: () => import('@/components/ItemOverview.vue')
        }
      ]
    },
    {
      path: '/issue/:issue_id/view',
      component: IssueViewerPage,
      name: 'issue-viewer',
      props: true,
      meta: {
        requiresAuth: false,
        realm: 'issueviewer'
      }
    },
    {
      path: '/issue/:issue_id/page/:page_id',
      component: IssuePage,
      name: 'page',
      props: true,
      meta: {
        requiresAuth: false,
        realm: 'issueviewer'
      }
    },
    {
      path: '/issue/:issue_id/page/:page_id/article/:article_id',
      name: 'article',
      redirect: to => ({
        name: 'issue-viewer',
        params: {
          issue_id: to.params.issue_id
        },
        query: {
          p: (to.params.page_id as string).match(/p0*(\d+)$/)[1],
          articleId: getShortArticleId(to.params.article_id as string)
        }
      })
    },
    {
      path: '/sources',
      name: 'sources',
      alias: '/media-sources',
      component: () => import('@/pages/SourcesOverviewPage.vue'),
      meta: {
        requiresAuth: false
      }
    },
    {
      path: '/newspapers',
      component: () => import('@/pages/Newspapers.vue'),
      children: [
        {
          path: '',
          component: NewspapersExplorerPage,
          name: 'newspapers',
          meta: {
            requiresAuth: false,
            realm: 'newspapers'
          }
        },
        {
          path: ':newspaper_id',
          component: NewspapersDetailPage,
          name: 'newspaper',
          meta: {
            requiresAuth: false,
            realm: 'newspapers'
          }
        },
        {
          path: ':newspaper_id/metadata',
          component: NewspapersDetailPage,
          name: 'newspaper_metadata',
          meta: {
            requiresAuth: false,
            realm: 'newspapers'
          }
        }
      ]
    },
    {
      path: '/entities',
      component: () => import('@/pages/Entities.vue'),
      children: [
        {
          path: '',
          component: EntitiesTemporaryPage,
          name: 'entities',
          meta: {
            requiresAuth: false,
            realm: 'entities'
          }
        },
        {
          path: ':entity_id',
          component: EntitiesDetailPage,
          name: 'entity',
          meta: {
            requiresAuth: false,
            realm: 'entities'
          }
        }
      ]
    },
    {
      path: '/playground',
      component: TestPage,
      meta: {
        requiresAuth: true
      }
    },
    {
      path: '/terms-of-use',
      name: 'termsOfUse',
      component: () => import('@/pages/TermsOfUse.vue'),
      meta: {
        requiresAuth: false
      }
    },
    {
      path: Routes.topics.path,
      component: () => import('@/pages/Topics.vue'),
      children: [
        // {
        //   path: '',
        //   component: TopicsExplorerPage,
        //   name: 'topics',
        //   meta: {
        //     requiresAuth: false
        //   }
        // },
        {
          path: Routes.topics.children.metadata.path,
          component: () => import('@/pages/TopicDetailPage.vue'),
          name: Routes.topics.children.metadata.name,
          meta: {
            requiresAuth: false
          }
        },
        {
          path: Routes.topics.children.topic.path,
          component: () => import('@/pages/TopicDetailPage.vue'),
          name: Routes.topics.children.topic.name,
          meta: {
            requiresAuth: false
          },
          children: [
            {
              path: Routes.topics.children.topic.children.overview.path,
              component: () => import('@/components/ItemOverview.vue'),
              name: Routes.topics.children.topic.children.overview.name
            },
            {
              path: Routes.topics.children.topic.children.metadata.path,
              component: () => import('@/components/topics/TopicMetadata.vue'),
              name: Routes.topics.children.topic.children.metadata.name
            },
            {
              path: Routes.topics.children.topic.children.contentItems.path,
              component: () => import('@/components/ListOfContentItems.vue'),
              name: Routes.topics.children.topic.children.contentItems.name
            }
          ]
        }
      ]
    },
    {
      name: 'contentItem',
      path: Routes.contentItem.path,
      // /content-item/<ID> and named links to the parent would otherwise leave
      // the child <router-view> empty: only the parent record ends up matched.
      redirect: { name: Routes.contentItem.children.transcript.name },
      component: () => import('@/pages/ContentItemPage.vue'),
      meta: {
        requiresAuth: true,
        realm: 'contentItem'
      },
      children: [
        {
          name: Routes.contentItem.children.transcript.name,
          component: () => import('@/components/contentItem/ContentItemTranscript.vue'),
          path: Routes.contentItem.children.transcript.path
        },
        {
          name: Routes.contentItem.children.similarItems.name,
          component: () => import('@/components/ListOfSimilarContentItems.vue'),
          path: Routes.contentItem.children.similarItems.path
        },
        {
          name: Routes.contentItem.children.citeAs.name,
          component: () => import('@/components/contentItem/ContentItemCard.vue'),
          path: Routes.contentItem.children.citeAs.path
        },
        {
          name: Routes.contentItem.children.debug.name,
          component: () => import('@/components/contentItem/ContentItemDebug.vue'),
          path: Routes.contentItem.children.debug.path
        }
      ]
    },
    {
      // legacy /article/:article_id URLs keep opening the issue viewer
      name: 'legacyArticle',
      path: '/article/:article_id',
      component: () => null,
      beforeEnter: async to => {
        const ci = await services.contentItems.get(to.params.article_id as string)
        return {
          name: 'issue-viewer',
          params: {
            issue_id: ci.issueId
          },
          query: {
            p: ci.facsimile?.pages?.[0]?.number,
            articleId: getShortArticleId(ci.id),
            text: '2'
          }
        }
      }
    },

    {
      name: 'audioContentItem',
      path: '/audio-content-item/:content_item_id',
      component: () => import('@/pages/AudioContentItemPage.vue'),
      meta: {
        requiresAuth: true,
        realm: 'contentItem'
      },
      children: [
        {
          name: Routes.audioContentItem.children.transcript.name,
          component: () => import('@/components/audio/AudioContentItemTranscript.vue'),
          path: Routes.audioContentItem.children.transcript.path
        },
        {
          name: Routes.audioContentItem.children.similarItems.name,
          component: () => import('@/components/ListOfSimilarContentItems.vue'),
          path: Routes.audioContentItem.children.similarItems.path
        },
        {
          name: Routes.audioContentItem.children.citeAs.name,
          component: () => import('@/components/contentItem/ContentItemCard.vue'),
          path: Routes.audioContentItem.children.citeAs.path
        },
        {
          name: Routes.audioContentItem.children.debug.name,
          component: () => import('@/components/contentItem/ContentItemDebug.vue'),
          path: Routes.audioContentItem.children.debug.path
        }
      ]
    },
    {
      path: '/compare',
      component: () => import('@/pages/SearchQueriesComparison.vue'),
      name: 'compare',
      meta: {
        requiresAuth: false
      }
    },
    {
      path: '/text-reuse',
      component: () => import('@/pages/TextReuse.vue'),
      meta: {
        requiresAuth: false,
        realm: 'textReuse'
      },
      children: [
        {
          path: '',
          component: () => import('@/components/TextReuseExplorerPage.vue'),
          name: 'textReuseOverview',
          meta: {
            requiresAuth: false,
            realm: 'textReuse'
          }
        },
        {
          path: 'statistics',
          component: () => import('@/components/TextReuseExplorerPage.vue'),
          name: 'textReuseStatistics',
          meta: {
            requiresAuth: false,
            realm: 'textReuse'
          }
        },
        {
          path: 'clusters',
          component: () => import('@/components/TextReuseExplorerPage.vue'),
          name: 'textReuseClusters',
          meta: {
            requiresAuth: false,
            realm: 'textReuse'
          }
        },
        {
          path: 'passages',
          component: () => import('@/components/TextReuseExplorerPage.vue'),
          name: 'textReusePassages',
          meta: {
            requiresAuth: false,
            realm: 'textReuse'
          }
        }
      ]
    },
    {
      path: '/text-reuse-clusters',
      component: () => import('@/pages/TextReuseClusters.vue'),
      name: 'text-reuse-clusters',
      // because of https://github.com/vuejs/vue-router/issues/822#issuecomment-255685008
      redirect: '/text-reuse-clusters/',
      meta: {
        requiresAuth: false
      },
      children: [
        {
          path: '',
          component: () => import('@/components/TextReuseClusterDetailPage.vue'),
          name: 'text-reuse-cluster-passages',
          meta: {
            requiresAuth: false
          }
        },
        {
          path: 'card',
          component: () => import('@/components/TextReuseClusterIdCardPage.vue'),
          name: 'text-reuse-cluster-detail',
          meta: {
            requiresAuth: false
          }
        },
        {
          path: 'connected-clusters',
          component: () => import('@/components/TextReuseConnectedClusters.vue'),
          name: 'text-reuse-connected-clusters',
          meta: {
            requiresAuth: false
          }
        }
      ]
    },
    {
      path: '/powervis',
      component: PowerUserVisualisation,
      name: 'powervis',
      meta: { requiresAuth: false }
    },
    {
      path: '/grinder',
      name: 'grinder',
      component: () => import('@/pages/Grinder.vue'),
      meta: {
        requiresAuth: true
      }
    },
    {
      path: Routes.mediaSource.path,
      component: () => import('@/pages/MediaSourcePage.vue'),
      name: Routes.mediaSource.name,
      meta: {
        requiresAuth: false
      },

      children: [
        {
          path: Routes.mediaSource.children.metadata.path,
          component: () => import('@/components/mediaSource/MediaSourceMetadata.vue'),
          name: Routes.mediaSource.children.metadata.name
        },
        {
          path: Routes.mediaSource.children.overview.path,
          name: Routes.mediaSource.children.overview.name,
          component: () => import('@/components/ItemOverview.vue'),
          meta: {
            requiresAuth: false
          }
        },
        {
          path: Routes.mediaSource.children.contentItems.path,
          name: Routes.mediaSource.children.contentItems.name,
          component: () => import('@/components/ListOfContentItems.vue'),
          meta: {
            requiresAuth: false
          }
        },
        {
          path: Routes.mediaSource.children.firstPages.path,
          name: Routes.mediaSource.children.firstPages.name,
          component: () => import('@/components/mediaSource/MediaSourceFirstPages.vue'),
          meta: {
            requiresAuth: false
          }
        }
      ]
    },
    {
      path: Routes.searchQueries.path,
      name: Routes.searchQueries.name,
      component: () => import('@/pages/SearchQueriesPage.vue'),
      redirect: { name: Routes.searchQueries.children.inspect.name },
      meta: {
        requiresAuth: true
      },
      children: [
        {
          path: Routes.searchQueries.children.inspect.path,
          name: Routes.searchQueries.children.inspect.name,
          component: () => import('@/pages/SearchQueriesInspectPage.vue')
        },
        {
          path: Routes.searchQueries.children.compare.path,
          name: Routes.searchQueries.children.compare.name,
          component: () => import('@/pages/SearchQueriesComparePage.vue')
        },
        {
          path: Routes.searchQueries.children.query.path,
          name: Routes.searchQueries.children.query.name,
          component: () => import('@/pages/SearchQueriesQueryPage.vue')
        }
      ]
    },
    {
      path: '/:catchAll(.*)',
      name: 'catchAll',

      component: () => import('@/pages/NotFoundPage.vue'),
      meta: {
        requiresAuth: false
      }
    }
  ]
})

router.beforeEach((to, from, next) => {
  console.debug(
    '[router/index] Navigation \- to :',
    to.name,
    to.path,
    'from',
    from.name,
    from.path,
    window.location.pathname
  )
  // If the URL is actually for the widget, STOP everything.
  // The browser should have handled this, but if the Main App caught it:
  if (window.location.pathname.startsWith('/widget')) {
    console.info(
      '[router/index] Navigation to /widget detected in Main App, stopping navigation to let the browser load the Widget App.'
    )
    window.location.href = to.fullPath
    return // Do not call next(), let the browser finish loading the other page
  }
  next()
})

router.beforeEach(
  /**
   * First Navigation guard that handles catch-all routes and checks if they represent modal dialog views.
   *
   * If the catch-all parameter matches a valid view in the Views constant, it sets the view in the store
   * and redirects to the appropriate route. If not, allows normal 404 handling.
   *
   * This guard intercepts undefined routes and attempts to match them against registered modal/dialog views
   * before treating them as actual 404 errors. If a match is found, it triggers the corresponding modal
   * dialog view and preserves navigation history.
   *
   * @param to - The target Route Object being navigated to.
   * @param from - The current route being navigated away from.
   * @param next - Function to resolve the navigation.
   *
   * @remarks
   * - If the catch-all route matches a valid view, it updates the views store and performs a redirect
   * - Attempts to return to the previous route if available, otherwise defaults to home
   * - If the catch-all parameter is not a valid view, navigation proceeds normally (likely to 404)
   *
   * @example
   * // User navigates to /invalid-view-name (not defined in routes)
   * // If 'invalid-view-name' exists in Views constant, the modal dialog is triggered
   * // Otherwise, the user is directed to NotFoundPage
   */
  (to, from, next) => {
    if (to.name === 'catchAll') {
      if (!Views.includes(to.params.catchAll as string)) {
        next()
        return
      }
      useViewsStore().setView(to.params.catchAll as string)

      // Check if there is a previous history entry to go back to
      if (from.name !== null && from.name !== 'catchAll') {
        // Ensure we don't infinitely redirect
        next({ path: from.fullPath, ...from, replace: true }) // Go back to the 'from' route
      } else {
        next({ name: 'home', replace: true }) // Default to home
      }
    } else {
      next()
    }
  }
)

router.beforeEach((to, from, next) => {
  // Block routes whose feature is disabled and explain why in an info modal.
  const featureGetter = to.meta.requiresFeature as 'isUserCollectionEnabled' | undefined
  if (featureGetter && !useFeaturesStore()[featureGetter]) {
    console.info('[router/index] Route blocked, feature disabled:', featureGetter, to.path)
    useViewsStore().setView(ViewUserCollectionDisabled)
    // on first load there is nowhere to go back to
    if (from.name) {
      next(false)
    } else {
      next({ name: 'home', replace: true })
    }
    return
  }
  next()
})

router.beforeEach((to, from, next) => {
  const pathWithPrefix = String(WebAppBaseUrl + to.path).replace(/\/+/g, '/')
  // console.info('[router/index] Routing \-to : to', to.name, to.path, 'from', from.name, from.path)
  // Vue.prototype.$renderMetaTags({ title: to.name })
  // # forward page to matomo analytics using base.URL
  const analytics = (window as any as { _paq?: AnalyticsObject })._paq
  if (analytics) {
    console.info(
      '[router/index] Matomo tracking \n - path: ',
      pathWithPrefix,
      ' \n - title:',
      to.name
    )
    analytics.push(['setCustomUrl', pathWithPrefix])
    analytics.push(['setDocumentTitle', to.name as string])
    analytics.push(['trackPageView'])
  } else {
    console.warn('[router/index] Matomo not loaded')
  }
  // clean yellow alert error messages
  const notificationsStore = useNotificationsStore()
  notificationsStore.cleanErrorMessage()
  if (to.name === 'login' && from.name && from.name !== 'login') {
    const userStore = useUserStore()
    userStore.setRedirectionRoute({
      name: from.name,
      path: from.path,
      query: from.query,
      params: from.params
    })
    next()
  } else if (to.meta.requiresAuth === false) {
    next()
  } else {
    services.app.authentication.getAccessToken().then(jwt => {
      if (jwt) {
        next()
      } else {
        next({
          name: 'login',
          query: {
            redirect: to.path
          }
        })
      }
    })
  }
})

export default router

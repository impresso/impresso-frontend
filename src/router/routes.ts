export const Routes = {
  audioContentItem: {
    path: '/audio-content-item/:content_item_id',
    name: 'audioContentItem',
    children: {
      transcript: {
        path: '',
        name: 'audioContentItemTranscript'
      },
      similarItems: {
        path: 'similar-items',
        name: 'audioContentItemSimilarItems'
      },
      citeAs: {
        path: 'cite-as',
        name: 'audioContentItemCiteAs'
      },
      debug: {
        path: 'debug',
        name: 'audioContentItemDebug'
      }
    }
  },
  collections: {
    path: '/collections',
    name: 'collectionsRoot',
    children: {
      overview: {
        name: 'collections',
        path: ''
      },
      collection: {
        name: 'collection',
        path: ':collection_id'
      }
    }
  },
  issue: {
    path: '/issue/:issue_id/view',
    name: 'issue-viewer'
  },
  issuePage: {
    path: '/issue/:issue_id',
    name: 'issue',
    children: {
      viewer: {
        path: 'viewer',
        name: 'issuePageViewer'
      },
      overview: {
        path: 'overview',
        name: 'issuePageOverview'
      }
    }
  },
  contentItem: {
    path: '/content-item/:content_item_id',
    name: 'contentItem',
    children: {
      transcript: {
        path: '',
        name: 'contentItemTranscript'
      },
      similarItems: {
        path: 'similar-items',
        name: 'contentItemSimilarItems'
      },
      citeAs: {
        path: 'cite-as',
        name: 'contentItemCiteAs'
      },
      debug: {
        path: 'debug',
        name: 'contentItemDebug'
      }
    }
  },
  emailVerification: {
    path: '/email-verification',
    name: 'emailVerification'
  },
  emailVerificationSuccess: {
    path: '/email-verification-success',
    name: 'emailVerificationSuccess'
  },
  plans: {
    path: '/plans',
    name: 'plans'
  },
  mediaSource: {
    path: '/media-source/:media_source_id',
    name: 'mediaSource',
    children: {
      contentItems: {
        path: 'content-items',
        name: 'mediaSourceContentItems'
      },
      metadata: {
        path: '',
        name: 'mediaSourceMetadata'
      },
      overview: {
        path: 'overview',
        name: 'mediaSourceOverview'
      },
      firstPages: {
        path: 'first-pages',
        name: 'mediaSourceFirstPages'
      }
    }
  },

  topics: {
    path: '/topics',
    name: 'topicsRoot',
    children: {
      metadata: {
        path: '',
        name: 'topics'
      },
      topic: {
        path: ':topic_id',
        name: 'topic',
        children: {
          overview: {
            path: '',
            name: 'topicOverview'
          },
          contentItems: {
            path: 'content-items',
            name: 'topicContentItems'
          },
          metadata: {
            path: 'metadata',
            name: 'topicMetadata'
          }
        }
      }
    }
  },
  search: {
    path: '/search',
    name: 'search'
  },
  searchImages: {
    path: '/search/images',
    name: 'searchImages'
  },
  viewImage: {
    path: '/search/images/:image_id',
    name: 'viewImage',
    children: {
      facsimile: {
        path: '',
        name: 'viewImageFacsimile'
      },
      citeAs: {
        path: 'cite-as',
        name: 'viewImageCiteAs'
      },
      similarItems: {
        path: 'similar-items',
        name: 'viewImageSimilarItems'
      }
    }
  },
  searchNgrams: {
    path: '/search/ngrams',
    name: 'searchNgrams'
  },
  searchQueries: {
    path: '/search-queries',
    name: 'searchQueries',
    children: {
      inspect: {
        path: 'inspect',
        name: 'searchQueriesInspect'
      },
      compare: {
        path: 'compare',
        name: 'searchQueriesCompare'
      },
      query: {
        path: ':query_id',
        name: 'searchQueriesQuery'
      }
    }
  }
} as const

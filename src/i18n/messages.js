const availabilityFilter = {
  hint: 'Select each category you want to include, even if your plan covers several.',
  selected:
    'Only this category will be included. Select other categories separately. | Results can match any of the {count} selected categories.',
  filtered: 'Selected access categories'
}

export default {
  en: {
    connectivityStatus: {
      offline: '⚡ offline!',
      online: ''
    },
    untitled: '(untitled)',
    label_rights: 'Rights',
    untitledContentItem: {
      default: 'Untitled content item',
      ad: 'Untitled advertisement',
      ar: 'Untitled article',
      ob: 'Untitled obituary',
      death_notice: 'Untitled obituary',
      weather: 'Untitled weather forecast',
      w: 'Untitled weather news',
      section: 'Untitled section',
      page: 'Untitled page',
      picture: 'Untitled picture',
      ch: 'Untitled chronicle',
      chapter: 'Untitled chapter',
      rb: 'Untitled radio broadcast',
      rbe: 'Untitled radio broadcast episode',
      dsc: 'Untitled radio documentary',
      ent: 'Untitled radio interview'
    },
    language: 'Language',
    languages: {
      de: 'German',
      fr: 'French',
      en: 'English'
    },
    counts: {
      filters: 'no filter | 1 filter | {count} filters'
    },
    imageTypeDescriptions: {
      not_image:
        'A page region detected as an image during layout recognition, but classified as non-image content, such as enlarged lettering.'
    },
    articleSegmentation: {
      label: 'Article segmentation',
      available: 'Available',
      notAvailable: 'Not available',
      unknown: 'Unknown',
      description:
        'Article segmentation identifies individual articles, advertisements and other content items within a newspaper page. Without segmentation, search results generally correspond to entire pages.'
    },
    buckets: {
      month: {
        1: 'January',
        2: 'February',
        3: 'March',
        4: 'April',
        5: 'May',
        6: 'June',
        7: 'July',
        8: 'August',
        9: 'September',
        10: 'October',
        11: 'November',
        12: 'December'
      },
      type: {
        ad: 'advertisement',
        ar: 'article',
        ob: 'obituary',
        tb: 'tables',
        section: 'section',
        uc: 'unclassified items',
        page: 'Page',
        death_notice: 'obituary (other)',
        weather: 'weather forecast',
        w: 'weather news (other)',
        picture: 'picture',
        ch: 'chronicle',
        rb: 'radio broadcast',
        rbe: 'radio broadcast episode',
        chapter: 'chapter',
        dsc: 'radio documentary',
        ent: 'radio interview',
        'no-type': 'No type provided'
      },
      sourceType: {
        newspaper: 'newspaper',
        radio: 'radio',
        radio_broadcast: 'radio broadcast'
      },
      sourceMedium: {
        print: 'print',
        digital: 'digital',
        audio: 'audio',
        typescript: 'typescript'
      },
      language: {
        de: 'German',
        fr: 'French',
        en: 'English',
        lb: 'Luxembourgish',
        it: 'Italian',
        es: 'Spanish',
        et: 'Estonian',
        pl: 'Polish',
        no: 'Norwegian',
        ca: 'Catalan',
        da: 'Danish',
        pt: 'Portuguese',
        fi: 'Finnish',
        el: 'Greek',
        la: 'Latin',
        hr: 'Croatian',
        ro: 'Romanian',
        hu: 'Hungarian',
        lt: 'Lithuanian',
        sl: 'Slovenian',
        tr: 'Turkish',
        cs: 'Czech',
        ja: 'Japanese',
        sw: 'Swahili',
        sq: 'Albanian',
        br: 'Breton',
        tl: 'Tagalog',
        sv: 'Swedish',
        cy: 'Welsh',
        bs: 'Bosnian',
        eo: 'Esperanto',
        id: 'Indonesian',
        ms: 'Malay',
        nb: 'Norwegian Bokmål',
        sk: 'Slovak',
        vi: 'Vietnamese',
        'n/a': 'Undefined language',
        nl: 'Dutch',
        undefined: 'Undefined language',
        no_lg: 'Undefined language'
      },
      copyright: {
        in_cpy: 'in copyright',
        pbl: 'public domain',
        unk: 'unknown'
      },
      dataDomain: {
        prt: 'private',
        pbl: 'public'
      },
      country: {
        CH: 'Switzerland',
        LU: 'Luxembourg',
        FR: 'France',
        DE: 'Germany',
        AT: 'Austria',
        IT: 'Italy',
        BE: 'Belgium',
        UK: 'United Kingdom'
      },
      dataProvider: {
        SNL: 'Swiss National Library',
        BNL: 'Luxembourg National Library',
        NZZ: 'NZZ',
        Migros: 'Migros',

        BNF: 'Bibliothèque nationale de France',
        SFA: 'Swiss Federal Archives'
      }
    },
    op: {
      or: 'OR',
      and: 'AND'
    },
    actions: {
      addToCollection: 'Save to Collection ...',
      search: 'Search',
      openMediaSourcePage: 'Open media source page',
      downloadMetadataAsCSV: 'Download metadata as CSV',
      confirm: 'confirm',
      register: 'Create account',
      addFilter: 'Refine your search with additional filters ...',
      addNewDateRangeFilter: 'Add new date filter ...',
      addContextualFilter: 'refine ...',
      barista: 'Barista',
      agree: 'I agree to the terms of use',
      accept: 'accept',
      changePassword: 'Change password',
      compare: 'compare ...',
      detail: 'more details...',
      downloadCsv: 'download csv',
      share: 'share...',
      embed: 'embed...',
      more: 'more...',
      searchMore: 'Open in Search page',
      remove: 'remove',
      removeAccount: 'Delete account',
      clear: 'clear',
      close: 'close',
      dismiss: 'dismiss',
      discard: 'discard changes',
      loading: 'loading...',
      reset: 'Reset',
      highlightItemOff: 'remove from the "observing" list',
      highlightItemOn: 'add to the "observing" list',
      idle: 'Please wait...',
      apply: 'Apply',
      applyChanges: 'Apply changes',
      applyChangesDetailed: 'apply changes (added: {added}, removed: {removed})',
      applyChangesDetailedAddedOnly: 'apply changes (added: {added})',
      addToCurrentFilters: 'Add to search',
      removeFromCurrentFilters: 'Remove filter from current search',
      resetPassword: 'Reset my password',
      addToCurrentFiltersDetailed:
        'Add selected option as search filter|Add <b> {count}</b> selected options',
      addToCurrentItemsDetailed:
        'View results for the item in this list ... | View results for 1 item in search page... | View results for <b> {count}</b> items in search page ...',
      addRangeToCurrentFilters: 'Apply range',
      viewAll: 'explore all ...',
      select_collection: 'Select a collection',
      login: 'log in',
      generatePattern: 'Generate Pattern',
      getSimilarImages: 'retrieve similar images ...',
      previewFilter: 'Preview filter',
      requestNewPassword: 'Apply changes',
      requestAccount: 'Request User Account',
      resetFilters: 'start fresh, reset filters!',
      refine: 'refine',
      resetItems: 'reset list',
      resetMyPassword: 'Reset your password',
      resetObservedItems: 'reset observed list',
      loadRandomPage: 'load random page',
      useCurrentQuery: 'Use most recent search query',
      addCurrentSearch: 'Add filters from your current search query',
      updateCurrentFilters: 'modify filter in current search',
      viewTopic: 'go to topic',
      readContentItem: 'read content item ...',
      semanticSearch: 'Semantic Search'
    },
    filters: {
      daterange: {
        item: 'from <span class="date">{start}</span> to <span class="date">{end}</span>'
      }
    },
    types: {
      location: 'location',
      person: 'person',
      human: 'human',
      newsagency: 'news agency',
      organisation: 'organisation',
      item: 'undefined type'
    },
    groupBy: {
      images: 'images',
      articles: 'articles',
      contents: 'contents'
    },
    browse: {
      images: 'Search in <span class="number">{count}</span> published images',
      articles: 'Search in <span class="number">{count}</span> published articles'
    },
    contentItems: 'Content Items',
    numbers: {
      options: '&nbsp; | (1 option) | ({n} options)',
      moreOptions: '&nbsp; | (1 more option) | ({n} more options)',
      items: '0|<span class="number">1</span> term | <span class="number">{n}</span> terms',
      additionalAudioContentItems:
        '0 other audio content item |<span class="number">1</span> other audio content item | <span class="number">{n}</span> other audio content items',

      audioContentItems:
        '0|<span class="number">1</span> audio content item | <span class="number">{n}</span> audio content items',
      itemsGeneric:
        'no items | <span class="number">1</span> item | <span class="number">{n}</span> items',
      clusterSize: '&nbsp; | single cluster | <span class="number">{n}</span> passages',
      lexicalOverlap: '<span class="number">{n}%</span> lexical overlap',
      ofPassages:
        '&nbsp; | of <span class="number">{n}</span> passages | of <span class="number">{n}</span> passages',
      passages:
        '0 passages | <span class="number">{n}</span> passage | <span class="number">{n}</span> passages',
      clusters:
        '0 clusters | <span class="number">{n}</span> cluster | <span class="number">{n}</span> clusters',
      contentItems:
        'no content items | <span class="number">1</span> content item | <span class="number">{n}</span> content items',
      collections:
        'no collections | <span class="number">1</span> collection | <span class="number">{n}</span> collections',
      mediaSources:
        'no media sources | <span class="number">1</span> media source | <span class="number">{n}</span> media sources',
      dataProviders:
        'no data providers | <span class="number">1</span> data provider | <span class="number">{n}</span> data providers',
      articles:
        'no content items | <span class="number">1</span> content item | <span class="number">{n}</span> content items',
      articlesInCommon:
        'no content items | <span class="number">1</span> content item in common | <span class="number">{n}</span> content items in common',
      images:
        'no images | <span class="number">1</span> image | <span class="number">{n}</span> images',
      pages:
        'no pages | <span class="number">1</span> page | <span class="number">{n}</span> pages',
      issues:
        'no issues | <span class="number">1</span> issue | <span class="number">{n}</span> issues',
      results:
        'no results | <span class="number">1</span> result | <span class="number">{n}</span> results',
      resultsPercent: '<span class="number">{n}</span>%',
      resultsAbsolute:
        '<span class="number">0</span> | <span class="number">{n}</span> | <span class="number">{n}</span>',
      articlesMatching:
        'no article contains <span class="highlight">{q}</span> | <span class="number">1</span> article contains <span class="highlight">{q}</span> | <span class="number">{n}</span> articles contain <span class="highlight">{q}</span>',
      articlesMatchingWithinSearch:
        'no articles matching <span class="highlight">{q}</span> and your search filters | <span class="number">1</span> article contains <span class="highlight">{q}</span> and your search filters | <span class="number">{n}</span> articles contain <span class="highlight">{q}</span> and your search filters',
      articlesMatchingSearchFilters:
        'no content items matching your search filters | <span class="number">1</span> content items matching your search filters | <span class="number">{n}</span> content items matching your search filters',
      relatedTopics:
        'no related topics | <span class="number">1</span> related topic | <span class="number">{n}</span> related topics',
      resultsParenthesis: '(empty, no results) | (1 result) | ({n} results)',
      collection: {
        countItems: '{countItems} saved items'
      },
      of: '<span class="number">{index}</span> of <span class="number">{total}</span>',
      unigramMentions:
        'no mentions of <span class="ngram-highlight">{unigram}</span> | <span class="number">1</span> mention of <span class="ngram-highlight">{unigram}</span> | <span class="number">{n}</span> mentions of <span class="ngram-highlight">{unigram}</span> ',
      ignoredFilters:
        "no message | * 1 search filter can't be applied. | * {n} search filters can't be applied.",
      ignoredFiltersDetailed:
        "no message | * 1 search filter can't be applied ({detail}). | * {n} search filters can't be applied ({detail}).",
      number: '<span class="number">{n}</span>',
      percentage: '<span class="number">{n}</span>'
    },
    loading: {
      audioContentItems: 'loading audio content items ...',
      additionalAudioContentItems: 'loading additional audio content items ...'
    },
    dates: {
      lastModifiedDate: 'last modified',
      publicationDate: 'published in {date}',
      publicationLifespan: '(published from {from} to {to})',
      includedLifespan:
        'available from <span class="date small-caps">{from}</span> to <span class="date small-caps">{to}</span>',
      notYetAvailable: 'not yet available',
      fromTo: 'from <span class="date">{from}</span> to <span class="date">{to}</span>',
      allResultsFallBetween:
        'All results fall between <span class="date">{from}</span> and <span class="date">{to}</span>'
    },
    result: {
      label: {
        image: {
          untitled: '(untitled image)'
        },
        entity: {
          untitled: '(untitled)'
        }
      }
    },
    pageNumber: 'p. {n}',
    pp: 'no pages | p.{pages} | pp.{pages} ({n} pages)',
    ppOf: 'p.{num} of {pages}',
    pps: 'no pages | p.{pages} | pp.{pages}',
    providedBy: 'provided by',
    readingTime: '{min} min read',
    reducedReadingTime: 'short text',
    applyCurrentSearchFiltersDisabled: 'Current filters cannot be applied.',
    errors: {
      changePassword: {
        wrongcredentials: 'Wrong credentials provided...',
        NotValidRegex: 'The new password is too easy to guess!'
      },
      images: {
        notAuthorized: 'The image is not available.'
      },
      Error: 'An unexpected error occurred: "{error}". Please try again later.',
      GeneralError: 'An error occurred: "{error}". Please try again later.',
      loggedInOnly: 'You need to be logged in to access this content.',
      TypeError: 'TypeError:',
      Timeout: 'Timeout:',
      NotFound: 'The resource requested was not found.',
      formError: 'Please correct the form below. <b>{error}</b>',
      BadRequest: 'Bad request.',
      NotImplemented: 'Not implemented.',
      Conflict: {
        UsernameExistError: 'This username is already taken!'
      },
      MethodNotAllowed: 'Method not allowed.',
      BadGateway: {
        SequelizeConnectionRefusedError:
          'Please reload the page. Connection troubles (network) with the impresso database',
        SequelizeConnectionError:
          'Please reload the page. Connection troubles (timeout) with the impresso database'
      },
      LoginFailed: 'Login Failed! The username and/or password was incorrect. Please try again.',
      Notauthenticated: 'Please logout, then login again. Authentication failed',
      Invalidauthenticationinformationnostrategyset:
        'Please reload the page, a couple of errors occurred',
      ResetPasswordGeneralError:
        'The reset password service is not is currently unavailable. Please try again later. <br/><br/>If the problem persists, please contact us at <a href="mailto:info@impresso-project.ch">info@impresso-project.ch</a>. <br/><br/> Message received: <b>{error}</b>'
    },
    paths: {
      newspapers: {
        find: 'while loading list of newspapers'
      },
      authentication: {
        remove: 'during logout.',
        create: 'while checking your credentials'
      },
      jobs: {
        find: 'while loading user activities'
      },
      images: {
        get: 'while loading contents'
      },
      entities: {
        find: 'while loading named entities'
      }
    },
    pages: {
      powervis: {
        title: 'XY visualisation'
      },
      termsOfUse: {
        title: 'Terms of Use'
      }
    },
    label: {
      page: {
        title: 'Page | Page | Pages',
        filterTitle: 'page number',
        filtered: 'results are filtered when:',
        selected: 'Filter results if they appear on <b>one of {count} selected</b> pages',
        description: 'filter results based on page number',
        empty: '(no results)',
        item: 'Page',
        context: {
          include: 'content available on selected pages',
          exclude: 'content <b>NOT</b> available on selected pages'
        }
      },
      issue: {
        title: 'Issue | Issue | Issues',
        filterTitle: 'issue',
        filtered: 'results are filtered when:',
        selected: 'filter results if they appear in <b>one of {count} selected</b> issues',
        description: 'check one or more issues to filter results',
        empty: '(no results)',
        item: 'Issue',
        context: {
          include: 'published in selected issues',
          exclude: '<b>NOT</b> published in selected issues'
        }
      },
      permissionExplore: {
        ...availabilityFilter,
        title: 'available in Web App | available in Web App | available in Web App',
        filterTitle: 'availability in Web App',
        empty: '(no results)',
        context: {
          include: 'explore is available',
          exclude: 'explore is <b>NOT</b> available'
        }
      },
      permissionGetTranscript: {
        ...availabilityFilter,
        title: 'Transcript permission',
        filterTitle: 'transcript availability',
        empty: '(no results)',
        context: {
          include: 'transcript is available',
          exclude: 'transcript is <b>NOT</b> available'
        }
      },
      permissionGetImage: {
        ...availabilityFilter,
        title: 'Facsimile permission',
        filterTitle: 'facsimile availability',
        empty: '(no results)',
        context: {
          include: 'facsimile is available',
          exclude: 'facsimile is <b>NOT</b> available'
        }
      },
      ocrQuality: {
        title: 'OCR quality | OCR quality | OCR qualities',
        filterTitle: 'OCR quality',
        filtered: 'Results are filtered when:',
        selected: 'Filter results if their OCR quality is within the range',
        description: 'Filter results based on OCR quality',
        empty: '(no results)',
        context: {
          include: 'OCR quality is within the range',
          exclude: 'OCR quality is <b>NOT</b> within the range'
        },
        item: 'OCR quality'
      },

      embedding: {
        title: 'Semantic similarity',
        filterTitle: 'semantic similarity',
        unnamed: 'Unnamed vector',
        filtered: 'Results are filtered when:',
        selected: 'Filter results if <b>one of {count} selected</b> embeddings applies',
        description: 'Check one or more embeddings to filter results',
        empty: '(no results)',
        context: {
          include: 'similar to selected embeddings',
          exclude: '<b>NOT</b> similar to selected embeddings'
        }
      },
      sourceType: {
        title: 'Media type | Media type | Media types',
        filterTitle: 'media type',
        filtered: 'Results are filtered when:',
        selected: 'Filter results if their media type is <b>one of {count} selected</b>',
        description: 'Filter results based on media type',
        empty: '(no results)',
        context: {
          include: 'content available as',
          exclude: 'content <b>NOT</b> available as'
        }
      },
      sourceMedium: {
        title: 'Source medium | Source medium | Source mediums',
        filterTitle: 'source medium',
        filtered: 'Results are filtered when:',
        selected: 'Filter results if their source medium is <b>one of {count} selected</b>',
        description: 'Filter results based on source medium',
        empty: '(no results)',
        context: {
          include: 'content available as',
          exclude: 'content <b>NOT</b> available as'
        }
      },
      collection: {
        title: 'Collection | Collection | Collections',
        filterTitle: 'collection',
        filtered: 'Results are filtered when:',
        selected: 'Filter results if <b>one of {count} selected</b> collections applies',
        description: 'Check one or more collection to filter results',

        empty: "... you haven't saved any result item in your collection",
        item: 'Collection'
      },
      contentLength: {
        title: 'Transcript length | Transcript length | Transcript lengths',
        filterTitle: 'transcript length',
        filtered: 'Results are filtered when:',
        selected: 'Filter results if they are within the range',
        description: 'Distribution of content items by number of tokens',
        empty: '(no results)',
        item: 'Transcript length'
      },

      copyright: {
        title: 'Copyright',
        filterTitle: 'copyright status',
        filtered: 'Results are filtered.',
        empty: '...',
        context: {
          include: 'Licensed as',
          exclude: '<b>NOT</b> licensed as'
        }
      },
      country: {
        title: 'Country of publication | Country of publication | Countries of publication',
        filterTitle: 'country of publication',
        filtered: 'results are filtered when:',
        selected:
          'filter results if they are published in <b>one of {count} selected</b> countries',
        description: 'check one or more countries to filter results',
        empty: '(no results)',
        item: 'Country of publication'
      },
      nag: {
        title: 'News agency | News agency | News agencies',
        filterTitle: 'news agency',
        filtered: 'results are filtered when:',
        selected: 'filter results if <b>one of {count} selected</b> news agencies applies',
        description: 'check one or more news agencies to filter results',
        empty: '(no results)',
        item: 'News agency'
      },
      newsagency: {
        title: 'News agency | News agency | News agencies',
        filterTitle: 'news agency',
        moreLikeThis: 'More news agencies',
        filtered: 'results are filtered when:',
        selected: 'filter results if <b>one of {count} selected</b> news agencies applies',
        description: 'check one or more news agencies to filter results',
        empty: '(no results)',
        item: 'News agency'
      },
      radiostation: {
        title: 'Radio station | Radio station | Radio stations',
        filterTitle: 'radio station',
        moreLikeThis: 'More radio stations',
        filtered: 'results are filtered when:',
        selected: 'filter results if <b>one of {count} selected</b> radio stations applies',
        description: 'check one or more radio stations to filter results',
        empty: '(no results)',
        item: 'Radio station'
      },
      organisation: {
        title: 'Organisation | Organisation | Organisations',
        filterTitle: 'organisation',
        moreLikeThis: 'More organisations',
        filtered: 'results are filtered when:',
        selected: 'filter results if <b>one of {count} selected</b> organisations applies',
        description: 'check one or more organisations to filter results',
        empty: '(no results)',
        item: 'Organisation',
        context: {
          include: 'mentioned',
          exclude: '<b>NOT</b> mentioned'
        }
      },
      mention: {
        title: 'Mention | Mention | Mentions',
        filterTitle: 'mention',
        filtered: 'results are filtered when:',
        selected: 'filter results if <b>one of {count} selected</b> mentions applies',
        description: 'check one or more mentions to filter results',
        empty: '(no results)',
        item: 'Mention',
        context: {
          include: 'mentioned',
          exclude: '<b>NOT</b> mentioned'
        }
      },
      dataDomain: {
        filterTitle: 'Data domain',
        empty: '...'
      },
      day: {
        title: 'Day | Day | Days',
        optionsTitle: 'Day of publication',
        optionsDescription: 'Number of Content Items per day'
      },
      daterange: {
        title: 'Filter by date of publication',
        item: 'From {start} to {end}'
      },
      entity: {
        title: 'filter by entity mentioned (experimental)'
      },
      isFront: 'Frontpage',
      language: {
        title: 'Language | Language | Languages',
        filterTitle: 'language',
        filtered: 'results are filtered when:',
        selected: 'filter results if they are written in <b>one of {count} selected</b> languages',
        description: 'check one or more languages to filter results',
        empty: '(no results)'
      },

      location: {
        title: 'Location | Location | Locations',
        filterTitle: 'location',
        filtered: 'results are filtered when:',
        selected: 'filter results if <b>one of {count} selected</b> locations is mentioned',
        description: 'check one or more locations to filter results',
        empty: 'There is no location available'
      },
      month: {
        title: 'Month | Month | Months',
        optionsTitle: 'Month of publication',
        optionsDescription: 'Number of Content Items per month',
        context: {
          include: 'published in the month of',
          exclude: '<b>NOT</b> published in the month of'
        }
      },
      newspaper: {
        title: 'Newspaper | Newspaper | Newspapers',
        filterTitle: 'media source',
        filtered: 'results are filtered when:',
        selected: 'filter results if they appear in <b>one of {count} selected</b> media sources',
        description: 'check one or more media sources to filter results',
        empty: '(no results)'
      },
      mediaSource: {
        title: 'Media source | Media source | Media sources',
        filterTitle: 'media source',
        filtered: 'results are filtered when:',
        selected: 'filter results if they appear in <b>one of {count} selected</b> media sources',
        description: 'check one or more media sources to filter results',
        empty: '(no results)',
        context: {
          include: 'published in selected media sources',
          exclude: '<b>NOT</b> in selected media sources'
        }
      },
      partner: {
        title: 'Data provider | Data provider | Data providers',
        filterTitle: 'provider',
        filtered: 'results are filtered when:',
        selected:
          'filter results if they are published in <b>one of {count} selected</b> providers',
        description: 'check one or more data providers to filter results',
        empty: '(no results)'
      },
      person: {
        title: 'Person | Person | Persons',
        filterTitle: 'person',
        filterBy: 'filter by person mentioned (experimental)',
        filtered: 'results are filtered when:',
        selected: 'filter results if <b>one of {count} selected</b> persons is mentioned',
        description: 'check one or more persons to filter results',
        empty: 'No person has been recognized in results'
      },
      range: {
        title: 'filter by {label}',
        item: '{label} [{start} TO {end}]'
      },
      string: {
        title: 'content item text',
        filterTitle: 'content item text'
      },
      textReuseClusterSize: {
        title: 'filter by text reuse cluster size',
        item: 'Cluster size',
        filterTitle: 'Cluster size'
      },
      textReuseClusterLexicalOverlap: {
        title: 'filter by text reuse cluster lexical overlap',
        item: 'Lexical overlap',
        filterTitle: 'Lexical overlap'
      },
      textReuseClusterDayDelta: {
        title: 'filter by text reuse time span in days',
        item: 'Text reuse time span',
        filterTitle: 'Time span in days'
      },
      textReuseCluster: {
        filterBy: 'filter by text reuse cluster',
        item: 'Text reuse cluster id',
        title: 'Text reuse cluster | Text reuse cluster | Text reuse clusters',
        description: 'check one or more text reuse clusters to filter results',
        selected: 'filter results if <b>one of {count} selected</b> text reuse clusters applies',
        filterTitle: 'text reuse cluster',
        filtered: 'results are filtered when:',
        empty: '(no results)',
        context: {
          include: 'included in selected clusters',
          exclude: '<b>NOT</b> included in selected clusters'
        }
      },
      title: {
        title: 'title'
      },
      type: {
        title: 'Item type | Item type | Item types',
        optionsTitle: 'Article content type',
        filterTitle: 'item type',
        filtered: 'results are filtered when:',
        selected: 'filter results if the item type is <b>one of {count} selected</b>',
        description: 'check one or more item types to filter results',
        empty: 'No item types available',
        context: {
          include: 'tagged as',
          exclude: '<b>NOT</b> tagged as'
        }
      },
      topic: {
        title: 'Topic | Topic | Topics',
        filterBy: 'filter by topic',
        filterTitle: 'topic',
        filtered: 'results are filtered when:',
        selected: 'filter results if <b>one of {count} selected</b> topics applies',
        description: 'check one or more topics to filter results',
        empty: 'There is no topic available'
      },
      useCurrentSearch: 'consider only results matching current search',
      year: {
        title: 'Year | Year | Years',
        optionsTitle: 'Year of publication',
        optionsDescription: 'Number of Content Items per year',
        context: {
          include: 'published in year',
          exclude: '<b>NOT</b> published in year'
        }
      },
      imageVisualContent: {
        title: 'Image detection | Image detection | Image detections',
        filterTitle: 'image detection',
        filtered: 'results are filtered when:',
        selected: 'filter results if <b>one of {count} selected</b> image detections applies',
        description: 'check one or more image detections to filter results',
        empty: '(no results)',
        context: {
          include: 'tagged as',
          exclude: '<b>NOT</b> tagged as'
        }
      },
      imageTechnique: {
        title: 'Technique | Technique | Techniques',
        filterTitle: 'technique',
        filtered: 'results are filtered when:',
        selected: 'filter results if <b>one of {count} selected</b> techniques applies',
        description: 'check one or more techniques to filter results',
        empty: '(no results)',
        context: {
          include: 'tagged as',
          exclude: '<b>NOT</b> tagged as'
        }
      },
      imageCommunicationGoal: {
        title: 'Purpose | Purpose | Purposes',
        filterTitle: 'purpose',
        filtered: 'results are filtered when:',
        selected: 'filter results if <b>one of {count} selected</b> purposes applies',
        description: 'check one or more purposes to filter results',
        empty: '(no results)',
        context: {
          include: 'tagged as',
          exclude: '<b>NOT</b> tagged as'
        }
      },
      imageContentType: {
        title: 'Visual category | Visual category | Visual categories',
        filterTitle: 'visual category',
        filtered: 'results are filtered when:',
        selected: 'filter results if <b>one of {count} selected</b> visual categories applies',
        description: 'check one or more visual categories to filter results',
        empty: '(no results)',
        context: {
          include: 'tagged as',
          exclude: '<b>NOT</b> tagged as'
        }
      }
    },
    tabs: {
      powervis: 'apply filters to visualisation',
      overview: 'overview',
      recommendations: 'recommendations',
      relatedArticles: '... related articles | 1 related article | {count} related articles',
      articles: '... articles | 1 article | {count} articles',
      entities: {
        observingList: 'observing list (<span style="color: blue">{n}</span>)',
        browseList: 'browse {n} entities'
      }
    },
    // Texts of the order menus, see `logic/orderBy.ts`. The keys are `order_by` values.
    sort: {
      name: { label: 'Name', asc: 'A–Z', desc: 'Z–A' },
      date: { label: 'Publication date', asc: 'oldest first', desc: 'newest first' },
      creationDate: { label: 'Creation date', asc: 'oldest first', desc: 'newest first' },
      dateLastModified: { label: 'Last modified', asc: 'oldest first', desc: 'newest first' },
      firstIssue: { label: 'First issue', asc: 'oldest first', desc: 'newest first' },
      lastIssue: { label: 'Last issue', asc: 'oldest first', desc: 'newest first' },
      relevance: { label: 'Relevance', asc: 'lowest first', desc: 'highest first' },
      ocrQuality: { label: 'OCR quality', asc: 'lowest first', desc: 'highest first' },
      count: { label: 'Number of articles', asc: 'fewest first', desc: 'most first' },
      'count-mentions': { label: 'Number of mentions', asc: 'fewest first', desc: 'most first' },
      'passages-count': { label: 'Number of passages', asc: 'fewest first', desc: 'most first' },
      clusterSize: { label: 'Cluster size', asc: 'smallest first', desc: 'largest first' },
      size: { label: 'Passage length', asc: 'shortest first', desc: 'longest first' },
      timeDifferenceDay: { label: 'Time difference', asc: 'shortest first', desc: 'longest first' },
      lexicalOverlap: { label: 'Lexical overlap', asc: 'lowest first', desc: 'highest first' },
      mean: { label: 'Mean', asc: 'lowest first', desc: 'highest first' },
      max: { label: 'Maximum', asc: 'lowest first', desc: 'highest first' }
    },
    sortBy: 'Order by',
    sortDefault: 'Default',
    collectionVisibility: {
      label: 'visibility',
      public: 'public',
      private: 'private',
      makePublic: 'make public',
      makePrivate: 'make private',
      notifications: {
        updatedPublic: 'Collection "{title}" is now public.',
        updatedPrivate: 'Collection "{title}" is now private.',
        updateError: 'Could not change visibility of collection "{title}".'
      }
    },
    more_info: 'More Info',
    currentSearch: 'current search',
    lexicalOverlap: 'lexical overlap',
    notFound: '(this is an empty list)',
    facsimileView: 'Facsimile',
    closeReadingView: 'Transcript',
    contextView: 'Facsimile + Transcript'
  },
  nl: {
    language: 'Taal',
    languages: {
      de: 'Duits',
      fr: 'Frans',
      en: 'Engels'
    }
  },
  fr: {
    language: 'Langue'
  }
}

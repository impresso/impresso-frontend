import Issue from './Issue'
import Newspaper from './Newspaper'
import Page, { IPage } from './Page'
import Region from './Region'
import ArticleTopic from './ArticleTopic'
import Tag from './Tag'
import ArticleBase, { ArticleBaseInterface } from './ArticleBase'
import { ContentItem, ContentItemAccessRights } from './generated/canonical/contentItem'
import { MediaSource } from './index'
import Topic from './Topic'

/**
 * @deprecated use `ContentItem` instead.
 * @interface ArticleInterface is an object representing a newspaper article
 * @param {String} country Country Code
 * @param {Array} collections List of Collection objects the article belongs to
 * @param {Date} date Date of the article
 * @param {String} excerpt First 20 or so words of an article
 * @param {Integer} dl number of entities (Document Length)
 * @param {Boolean} isCC wether the article regions are corrected
 * @param {Boolean} isFront appears on the frontpage
 * @param {Issue} issue Issue object of the article
 * @param {Array} labels Array of Strings with labels for the article
 * @param {String} language The language of the article
 * @param {Array} matches Array of Matches objects
 * @param {Interger} nbPages article page spread
 * @param {Newspaper} newspaper Newspaper object
 * @param {Array} regions Array of Region objects
 * @param {Integer} size character count
 * @param {Array} tags Array of Tag objects
 * @param {Interger} time Unix timestamp of the article
 * @param {String} title Title of the article
 * @param {String} type type of article 'ad' = advertisement, 'ar' = article, 'image' = image
 * @param {String} id Unique identifier for the article
 * @param {Number} year Year of the article
 */
export interface ArticleInterface extends ArticleBaseInterface {
  country: string
  dl: number
  isFront: boolean
  language: string
  time: number
  year: number
  date: Date
  issue: Issue
  labels: string[]
  dataProvider: string
  newspaper: Newspaper
  mediaSource: MediaSource
  regions: Region[]
  tags: Tag[]
  topics: ArticleTopic[]
  images: any[]
  copyright?: ContentItemAccessRights['copyright']
}

/**
 * @deprecated use `ContentItem` instead.
 */
export interface ArticleConstructorParams {
  country?: string
  collections?: any[]
  date?: Date | string | number
  excerpt?: string
  dl?: number
  isCC?: boolean
  isFront?: boolean
  accessRight?: string
  issue?: Issue | any
  labels?: string[]
  language?: string
  matches?: any[]
  nbPages?: number
  dataProvider?: string
  newspaper?: Newspaper
  mediaSource?: MediaSource
  pages?: IPage[] | any[]
  regions?: Region[] | any[]
  size?: number
  tags?: Tag[] | any[]
  time?: number
  title?: string
  type?: string
  id?: string
  year?: number
  topics?: ArticleTopic[] | any[]
  images?: any[]
  locations?: any[]
  persons?: any[]
  contentLineBreaks?: any[]
  regionBreaks?: any[]
  mentions?: any[]
  content?: string
  copyright?: ContentItemAccessRights['copyright']
}

/**
 * @deprecated use `ContentItem` instead.
 */
export default class Article extends ArticleBase implements ArticleInterface {
  country: string
  dl: number
  isFront: boolean
  language: string
  time: number
  year: number
  date: Date
  issue: Issue
  labels: string[]
  newspaper: Newspaper
  mediaSource: MediaSource
  regions: Region[]
  tags: Tag[]
  topics: ArticleTopic[]

  /**
   * Convert a new `ContentItem` model to an `Article` model.
   * All new and refactored code must use `ContentItem`.
   *
   * @param contentItem ContentItem from the API
   * @returns Article instance
   */
  static fromContentItem(contentItem: ContentItem): Article {
    const { id, issueId, meta, text, semanticEnrichments, facsimile, access } = contentItem

    // Create a newspaper instance from meta data
    const newspaper = new Newspaper({
      id: meta?.mediaId ?? '',
      name: meta?.mediaId ?? '',
      acronym: meta?.mediaId ?? ''
    })

    // Create an issue instance
    const issue = new Issue({
      id: issueId ?? '',
      newspaper: newspaper,
      date: meta?.date ? new Date(meta.date) : new Date()
    })

    // Map topics if they exist
    const topics =
      semanticEnrichments?.topics?.map(
        topic =>
          new ArticleTopic({
            topicId: topic.id,
            articleId: contentItem.id,
            relevance: topic.relevance,
            topic: new Topic({
              id: topic.id,
              language: topic.languageCode,
              label: topic.label
            })
          })
      ) ?? []

    // Map collections to tags
    /*
    const tags =
      semanticEnrichments?.collections?.map(
        collection =>
          new Tag({
            id: collection.id,
            name: collection.name
          })
      ) ?? []
    */
    const tags = []

    // Map pages
    const pages =
      facsimile?.pages?.map(
        (page, idx) =>
          new Page({
            id: page.id ?? `page-${idx}`,
            num: page.number ?? idx + 1,
            iiif: page.iiif?.manifestUrl ?? '',
            iiifThumbnail: page.iiif?.thumbnailUrl ?? ''
          })
      ) ?? []

    // Create regions from coordinates if available
    const regions = []
    if (facsimile?.pages) {
      facsimile.pages.forEach((page, pageIdx) => {
        if (page.regionCoordinates) {
          page.regionCoordinates.forEach(coords => {
            regions.push(
              new Region({
                articleId: contentItem.id,
                pageId: page.id ?? `page-${pageIdx}`,
                coords,
                iiif: page.iiif?.manifestUrl ?? ''
              })
            )
          })
        }
      })
    }

    // Map named entities
    const persons =
      semanticEnrichments?.namedEntities?.persons?.map(person => ({
        id: person.id,
        name: person.label,
        count: person.count
      })) ?? []

    const locations =
      semanticEnrichments?.namedEntities?.locations?.map(location => ({
        id: location.id,
        name: location.label,
        count: location.count
      })) ?? []

    // Extract line breaks
    const contentLineBreaks = facsimile?.lineBreaks ?? []
    const regionBreaks = facsimile?.regionBreaks ?? []

    // Extract mentions for highlighting
    const mentions = []
    if (semanticEnrichments?.mentions) {
      Object.entries(semanticEnrichments.mentions).forEach(([type, typeItems]) => {
        typeItems?.forEach(item => {
          if (item.startOffset !== undefined && item.endOffset !== undefined) {
            mentions.push({
              type,
              surface: item.surfaceForm,
              offsets: [item.startOffset, item.endOffset],
              confidence: item.mentionConfidence
            })
          }
        })
      })
    }

    // Create article parameters
    const articleParams: ArticleConstructorParams = {
      id: id,
      title: text?.title ?? '',
      excerpt: text?.snippet ?? '',
      content: text?.content ?? '',
      language: text?.langCode ?? '',
      country: meta?.countryCode ?? '',
      date: meta?.date ? new Date(meta.date) : new Date(),
      year: meta?.date ? new Date(meta.date).getFullYear() : 0,
      time: meta?.date ? new Date(meta.date).getTime() : 0,
      size: text?.contentLength ?? 0,
      type: text?.itemType ?? '',
      isCC: facsimile?.isCoordinatesConverted ?? false,
      isFront: facsimile?.isFrontPage ?? false,
      nbPages: facsimile?.pagesCount ?? 0,
      dl: semanticEnrichments?.namedEntities
        ? Object.values(semanticEnrichments.namedEntities).flat().filter(Boolean).length
        : 0,
      accessRight: access?.dataDomain ?? 'na',
      dataProvider: meta?.partnerId ?? '',
      copyright: access?.copyright,
      newspaper,
      issue,
      topics,
      tags,
      pages,
      regions,
      persons,
      locations,
      contentLineBreaks,
      regionBreaks,
      mentions,
      mediaSource: {
        name: meta?.mediaId ?? '',
        type: meta?.sourceType ?? 'newspaper',
        id: meta?.mediaId ?? ''
      },
      collections:
        semanticEnrichments?.collections?.map(c => ({
          id: c.id,
          name: c.title
        })) ?? [],
      matches:
        text?.matches?.map(match => ({
          fragment: match.fragment,
          coords: match.coords,
          pageId: match.pageId,
          iiif: match.iiif
        })) ?? [],
      images: []
    }

    return new Article(articleParams)
  }

  constructor({
    country = '',
    collections = [],
    date = new Date(),
    excerpt = '',
    dl = 0,
    isCC = false,
    isFront = false,
    accessRight = 'na',
    issue = new Issue(),
    labels = [],
    language = '',
    matches = [],
    nbPages = 0,
    dataProvider = '',
    newspaper = new Newspaper(),
    mediaSource = undefined,
    pages = [],
    regions = [],
    size = 0,
    tags = [],
    time = 0,
    title = '',
    type = '',
    id = '',
    year = 0,
    topics = [], // array of ArticleTopic instances
    images = [],
    locations = [],
    persons = [],
    contentLineBreaks = [],
    regionBreaks = [],
    mentions = [],
    content = '',
    copyright
  }: ArticleConstructorParams = {}) {
    super({
      id,
      type,
      title,
      excerpt,
      isCC,
      size,
      nbPages,
      pages,
      persons,
      locations,
      collections,
      accessRight,
      // to be added dinamically from TOC
      matches,
      images,
      contentLineBreaks,
      regionBreaks,
      mentions,
      content,
      dataProvider,
      copyright
    })
    // missing data from ArticleBase
    this.country = String(country)
    this.dl = typeof dl === 'string' ? parseInt(dl, 10) : dl
    this.isFront = Boolean(isFront)
    this.language = String(language)
    this.time = typeof time === 'string' ? parseInt(time, 10) : time
    this.year = typeof year === 'string' ? parseInt(year, 10) : year

    if (date instanceof Date) {
      this.date = date
    } else if (date) {
      this.date = new Date(date)
    }

    if (issue instanceof Issue) {
      this.issue = issue
    } else {
      this.issue = new Issue(issue)
    }

    this.labels = labels.map(label => String(label))

    this.dataProvider = dataProvider
    if (newspaper instanceof Newspaper) {
      this.newspaper = newspaper
    } else {
      this.newspaper = new Newspaper(newspaper)
    }
    // temporary hack
    this.mediaSource = mediaSource
    if (!this.mediaSource && this.newspaper) {
      this.mediaSource = {
        name: this.newspaper.acronym,
        type: 'newspaper',
        id: this.newspaper.id
      }
    }
    this.pages = pages.map(page => {
      if (page instanceof Page) {
        return page
      }
      return new Page(page)
    })

    this.regions = regions.map(region => {
      if (region instanceof Region) {
        return region
      }
      return new Region(region)
    })

    this.tags = tags.map(tag => {
      if (tag instanceof Tag) {
        return tag
      }
      return new Tag(tag)
    })

    this.topics = topics.map(topic => {
      if (topic instanceof ArticleTopic) {
        return topic
      }
      return new ArticleTopic(topic)
    })

    this.images = images
  }
}

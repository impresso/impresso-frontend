import { describe, expect, it } from 'vitest'
import { MockContentItemPublicDomain } from '.storybook/mockData/contentItems'
import Article from './Article'
import type { ContentItem } from './generated/canonical/contentItem'

describe('Article.fromContentItem', () => {
  it('keeps the copyright status apart from the access setting', () => {
    const article = Article.fromContentItem({
      ...MockContentItemPublicDomain,
      access: { ...MockContentItemPublicDomain.access, copyright: 'in_cpy', dataDomain: 'pbl' }
    } as ContentItem)

    expect(article.copyright).toBe('in_cpy')
    expect(article.accessRight).toBe('pbl')
  })

  it('has no copyright status when the content item has no access information', () => {
    const article = Article.fromContentItem({
      ...MockContentItemPublicDomain,
      access: undefined
    } as unknown as ContentItem)

    expect(article.copyright).toBeUndefined()
  })
})

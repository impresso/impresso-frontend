import { describe, expect, it } from 'vitest'
import { buildExportDescription } from './exportDescription'

const describeFilters = (
  ...filters: Parameters<typeof buildExportDescription>[0]['filters'] & {}
) => buildExportDescription({ filters })

describe('buildExportDescription', () => {
  it('uses names instead of codes and leaves out the implicit filter', () => {
    expect(
      buildExportDescription({
        filters: [
          { type: 'hasTextContents', q: undefined },
          { type: 'country', q: ['UK'] },
          { type: 'language', q: ['tl', 'fi', 'sv'] },
          { type: 'hasTextContents', q: undefined }
        ] as never,
        totalRows: 25
      })
    ).toBe(
      'Search export - country: United Kingdom; language: Tagalog or Finnish or Swedish (25 content items)'
    )
  })

  it('takes the names of entities, newspapers and topics from the loaded items', () => {
    expect(
      describeFilters(
        { type: 'newspaper', q: ['GDL'], items: [{ uid: 'GDL', name: 'Gazette de Lausanne' }] },
        {
          type: 'person',
          q: ['p1', 'p2'],
          op: 'AND',
          items: [
            { id: 'p2', name: 'Wolfgang Amadeus Mozart' },
            { id: 'p1', name: 'Jean-Jacques Rousseau' }
          ]
        },
        {
          type: 'topic',
          q: ['t1'],
          items: [{ id: 't1', excerpt: [{ w: 'piano' }, { w: 'opéra' }] }]
        }
      )
    ).toBe(
      'Search export - newspaper: Gazette de Lausanne; person: Jean-Jacques Rousseau and Wolfgang Amadeus Mozart; topic: piano · opéra'
    )
  })

  it('keeps the ID as long as the name is not loaded', () => {
    expect(
      describeFilters({
        type: 'person',
        q: ['p1', 'p2'],
        items: [{ id: 'p1' }, { id: 'p3', name: 'X' }]
      })
    ).toBe('Search export - person: p1 or p2')
  })

  it('describes keywords, excluded filters, dates, months and ranges', () => {
    expect(
      describeFilters(
        { type: 'string', q: 'Somme' },
        { type: 'language', q: 'de', context: 'exclude' },
        { type: 'daterange', q: '1916-06-16T00:00:00Z TO 1916-12-12T23:59:59Z' },
        { type: 'month', q: ['6'] },
        { type: 'contentLength', q: ['10', '500'] }
      )
    ).toBe(
      'Search export - query: Somme; not language: German; date range: Jun 16, 1916 to Dec 12, 1916; month: June; content length: 10 to 500'
    )
  })

  it('shortens long lists', () => {
    expect(describeFilters({ type: 'year', q: ['1901', '1902', '1903', '1904', '1905'] })).toBe(
      'Search export - year: 1901 or 1902 or 1903 +2 more'
    )
  })

  it('gives the origin of a semantic search, not its vector', () => {
    const q = `gte-768:${'A'.repeat(4000)}`
    expect(describeFilters({ type: 'embedding', q, label: 'women at work' })).toBe(
      'Search export - similar to: women at work'
    )
    expect(describeFilters({ type: 'embedding', q })).toBe(
      'Search export - similar to: an unnamed text or image'
    )
  })

  it('tells when there are no filters, or only the implicit one', () => {
    const expected =
      'Search export - all published content (no filters applied) (1,000 content items)'
    expect(buildExportDescription({ totalRows: 1000 })).toBe(expected)
    expect(
      buildExportDescription({
        filters: [{ type: 'hasTextContents', q: undefined }] as never,
        totalRows: 1000
      })
    ).toBe(expected)
  })

  it('counts the selected items', () => {
    expect(buildExportDescription({ selectedCount: 12 })).toBe(
      'Export of 12 selected content items'
    )
    expect(buildExportDescription({ selectedCount: 1 })).toBe('Export of 1 selected content item')
  })
})

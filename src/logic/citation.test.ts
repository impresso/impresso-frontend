import { describe, expect, it } from 'vitest'
import {
  formatCitationBibtex,
  formatCitationDate,
  formatCitationHtml,
  formatPages,
  getZoteroMetaTags,
  parseCitationDate,
  type CitationData
} from './citation'

const article: CitationData = {
  id: 'IMP-1920-06-09-a-i0104',
  title: 'Article title',
  mediaName: "L'Impartial",
  partnerName: 'Swiss National Library',
  date: new Date('1920-06-09T00:00:00Z'),
  pages: [8],
  url: 'https://impresso-project.ch/app/content-item/IMP-1920-06-09-a-i0104',
  isBroadcast: false,
  accessDate: new Date('2026-12-23T10:00:00Z')
}

const broadcast: CitationData = {
  id: 'TelSonne-1995-09-21-a-i0001',
  title: 'Les ravages de la grippe et comment s’en protéger',
  mediaName: 'Le téléphone sonne',
  partnerName: 'Institut national de l’audiovisuel (INA)',
  date: new Date('1995-09-21T00:00:00Z'),
  pages: [],
  url: 'https://impresso-project.ch/app/audio-content-item/TelSonne-1995-09-21-a-i0001',
  isBroadcast: true,
  accessDate: new Date('2026-12-23T10:00:00Z')
}

describe('citation helpers', () => {
  it('formats dates in UTC as "9 June 1920"', () => {
    expect(formatCitationDate(new Date('1920-06-09T00:00:00Z'))).toBe('9 June 1920')
  })

  it('ignores missing or invalid dates', () => {
    expect(parseCitationDate(undefined)).toBeUndefined()
    expect(parseCitationDate('not a date')).toBeUndefined()
  })

  it('formats single pages, ranges and lists', () => {
    expect(formatPages([])).toBe('')
    expect(formatPages([8])).toBe('p. 8')
    expect(formatPages([7, 8])).toBe('pp. 7–8')
    expect(formatPages([3, 7])).toBe('pp. 3, 7')
  })
})

describe('formatCitationHtml', () => {
  it('cites a newspaper article with partner and Impresso', () => {
    expect(formatCitationHtml(article)).toBe(
      '“Article title.” <i>L&#39;Impartial</i>, 9 June 1920, p. 8. ' +
        'Digitised by Swiss National Library. ' +
        'Accessed via Impresso – Media Monitoring of the Past. ' +
        `<a href="${article.url}" target="_blank" rel="noopener noreferrer">${article.url}</a>`
    )
  })

  it('starts with the newspaper when there is no title', () => {
    expect(formatCitationHtml({ ...article, title: undefined })).toMatch(
      /^<i>L&#39;Impartial<\/i>, 9 June 1920, p\. 8\. Digitised by/
    )
  })

  it('does not add a full stop after a title ending with punctuation', () => {
    expect(formatCitationHtml({ ...article, title: 'Who is there?' })).toMatch(/^“Who is there\?”/)
  })

  it('cites a radio broadcast without pages and with the archive name', () => {
    expect(formatCitationHtml(broadcast)).toBe(
      '“Les ravages de la grippe et comment s’en protéger.” <i>Le téléphone sonne</i>, 21 September 1995. ' +
        'Institut national de l’audiovisuel (INA). ' +
        'Accessed via Impresso – Media Monitoring of the Past. ' +
        `<a href="${broadcast.url}" target="_blank" rel="noopener noreferrer">${broadcast.url}</a>`
    )
  })

  it('escapes HTML in titles', () => {
    expect(formatCitationHtml({ ...article, title: '<script>x</script>' })).toContain(
      '&lt;script&gt;x&lt;/script&gt;'
    )
  })
})

describe('formatCitationBibtex', () => {
  it('uses the content item id as key and the newspaper as journal', () => {
    expect(formatCitationBibtex(article)).toBe(
      [
        '@article{IMP-1920-06-09-a-i0104,',
        '  title = {Article title},',
        "  journal = {L'Impartial},",
        '  year = {1920},',
        '  month = jun,',
        '  day = {9},',
        '  pages = {8},',
        '  url = {https://impresso-project.ch/app/content-item/IMP-1920-06-09-a-i0104},',
        '  urldate = {2026-12-23},',
        '  note = {Digitised by Swiss National Library. Accessed via Impresso – Media Monitoring of the Past.}',
        '}'
      ].join('\n')
    )
  })

  it('does not use the partner as publisher', () => {
    expect(formatCitationBibtex(article)).not.toContain('publisher')
  })

  it('uses a page range and omits a missing title', () => {
    const bibtex = formatCitationBibtex({ ...article, title: undefined, pages: [7, 8] })
    expect(bibtex).not.toContain('title =')
    expect(bibtex).toContain('pages = {7--8}')
  })

  it('cites a radio broadcast as misc', () => {
    const bibtex = formatCitationBibtex(broadcast)
    expect(bibtex).toMatch(/^@misc\{TelSonne-1995-09-21-a-i0001,/)
    expect(bibtex).toContain('howpublished = {Radio broadcast, Le téléphone sonne}')
    expect(bibtex).not.toContain('pages')
    expect(bibtex).toContain(
      'note = {Institut national de l’audiovisuel (INA). Accessed via Impresso – Media Monitoring of the Past.}'
    )
  })

  it('escapes BibTeX special characters', () => {
    expect(formatCitationBibtex({ ...article, title: 'Profits & 10% loss' })).toContain(
      'title = {Profits \\& 10\\% loss}'
    )
  })
})

describe('getZoteroMetaTags', () => {
  it('describes a newspaper article without forcing the journal article type', () => {
    expect(getZoteroMetaTags({ ...article, pages: [7, 8], language: 'fr' })).toEqual({
      'z.itemType': 'newspaperArticle',
      citation_title: 'Article title',
      'z.publicationTitle': "L'Impartial",
      citation_date: '1920-06-09',
      'z.pages': '7-8',
      'z.archive': 'Swiss National Library',
      citation_language: 'fr',
      citation_public_url: article.url,
      'z.extra':
        'Digitised by Swiss National Library. Accessed via Impresso – Media Monitoring of the Past.'
    })
  })

  it('describes a radio broadcast with its programme and no pages', () => {
    const tags = getZoteroMetaTags(broadcast)
    expect(tags['z.itemType']).toBe('radioBroadcast')
    expect(tags['z.programTitle']).toBe('Le téléphone sonne')
    expect(tags).not.toHaveProperty('z.publicationTitle')
    expect(tags).not.toHaveProperty('z.pages')
  })

  it('omits fields that are missing', () => {
    const tags = getZoteroMetaTags({
      ...article,
      title: undefined,
      date: undefined,
      partnerName: undefined
    })
    expect(tags).not.toHaveProperty('citation_title')
    expect(tags).not.toHaveProperty('citation_date')
    expect(tags).not.toHaveProperty('z.archive')
    expect(tags['z.extra']).toBe('Accessed via Impresso – Media Monitoring of the Past.')
  })
})

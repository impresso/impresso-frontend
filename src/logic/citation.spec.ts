import { describe, expect, it } from 'vitest'
import type { ContentItem } from '@/models/generated/canonical/contentItem'
import {
  formatCitationBibtex,
  formatCitationHtml,
  getCitationData,
  type CitationData
} from './citation'

const newspaper: CitationData = {
  id: 'IMP-1920-06-09-a-i0104',
  title: 'Os ! refrain',
  mediaName: "L'Impartial",
  providerName: 'Swiss National Library',
  date: '1920-06-09T00:00:00.000Z',
  pages: [8],
  url: 'https://impresso-project.ch/app/content-item/IMP-1920-06-09-a-i0104',
  isAudio: false
}
const radio: CitationData = {
  id: 'j_midi-1992-09-24-a-i0001',
  title: 'Après les inondations',
  mediaName: 'Journal de midi',
  providerName: 'Swiss Radio Television (RTS)',
  date: '1992-09-24T00:00:00.000Z',
  pages: [],
  url: 'https://impresso-project.ch/app/content-item/j_midi-1992-09-24-a-i0001',
  isAudio: true
}

describe('getCitationData', () => {
  it('reads the title, date, pages and medium of a content item', () => {
    const contentItem = {
      id: 'a',
      meta: { date: '1920-06-09', sourceType: 'newspaper', sourceMedium: 'print' },
      text: { title: '  ' },
      facsimile: { pages: [{ number: 2 }, {}] }
    } as ContentItem
    expect(getCitationData(contentItem, { mediaName: 'M', providerName: 'P', url: 'U' })).toEqual({
      id: 'a',
      title: undefined,
      mediaName: 'M',
      providerName: 'P',
      url: 'U',
      date: '1920-06-09',
      pages: [2],
      isAudio: false
    })
  })
})

describe('formatCitationHtml', () => {
  it('names the source, the provider and Impresso', () => {
    expect(formatCitationHtml(newspaper)).toBe(
      "“Os ! refrain.” <i>L'Impartial</i>, 9 June 1920, p. 8. Digitised by Swiss National Library. Accessed via Impresso – Media Monitoring of the Past. https://impresso-project.ch/app/content-item/IMP-1920-06-09-a-i0104"
    )
  })

  it('starts with the source when there is no title', () => {
    expect(formatCitationHtml({ ...newspaper, title: undefined })).toMatch(
      /^<i>L'Impartial<\/i>, 9 June 1920/
    )
  })

  it('does not say that a radio recording was digitised, and has no page', () => {
    expect(formatCitationHtml(radio)).toContain(
      '<i>Journal de midi</i>, 24 September 1992. Provided by Swiss Radio Television (RTS). Accessed'
    )
  })

  it('adds the date of access in local time', () => {
    expect(formatCitationHtml({ ...newspaper, accessedOn: new Date(2026, 11, 30) })).toContain(
      'Accessed via Impresso – Media Monitoring of the Past, 30 December 2026. https'
    )
  })

  it.each([
    [[3, 4, 5], 'pp. 3–5.'],
    [[5, 1, 2], 'pp. 1–2, 5.'],
    [[1, 4], 'pp. 1, 4.']
  ])('lists the pages %j as %s', (pages, expected) => {
    expect(formatCitationHtml({ ...newspaper, pages })).toContain(expected)
  })

  it('does not double the punctuation at the end of a title', () => {
    expect(formatCitationHtml({ ...newspaper, title: 'Quo vadis?' })).toContain('“Quo vadis?” ')
  })

  it('escapes HTML in titles', () => {
    const html = formatCitationHtml({ ...newspaper, title: '<img src=x onerror=alert(1)>' })
    expect(html).not.toContain('<img')
  })

  it('leaves out what is unknown', () => {
    expect(
      formatCitationHtml({ ...newspaper, title: undefined, date: 'x', pages: [], providerName: '' })
    ).toMatch(/^<i>L'Impartial<\/i>\. Accessed via/)
  })
})

describe('formatCitationBibtex', () => {
  it('uses the content item id as key and names the provider in the note', () => {
    expect(formatCitationBibtex({ ...newspaper, accessedOn: new Date(2026, 11, 30) })).toBe(
      `@article{IMP-1920-06-09-a-i0104,
  title = {{Os ! refrain}},
  journal = {L'Impartial},
  year = {1920},
  month = jun,
  day = {9},
  pages = {8},
  url = {https://impresso-project.ch/app/content-item/IMP-1920-06-09-a-i0104},
  urldate = {2026-12-30},
  note = {Digitised by Swiss National Library. Accessed via Impresso – Media Monitoring of the Past. Content item ID: IMP-1920-06-09-a-i0104}
}`
    )
  })

  it('is not an article for a radio broadcast, and has no empty pages', () => {
    const bibtex = formatCitationBibtex(radio)
    expect(bibtex).toMatch(/^@misc\{j_midi-1992-09-24-a-i0001,/)
    expect(bibtex).toContain('howpublished = {Radio broadcast, Journal de midi}')
    expect(bibtex).not.toContain('pages')
    expect(bibtex).toContain('Content item ID: j\\_midi-1992-09-24-a-i0001')
  })

  it('escapes special characters, so that braces stay balanced', () => {
    expect(formatCitationBibtex({ ...newspaper, title: '50 % & {x' })).toContain(
      'title = {{50 \\% \\& \\textbraceleft{}x}}'
    )
  })
})

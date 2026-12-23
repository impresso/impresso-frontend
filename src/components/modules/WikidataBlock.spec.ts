import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import WikidataBlock from './WikidataBlock.vue'

function render(wikidata: Record<string, unknown>) {
  return mount(WikidataBlock, {
    props: { item: { wikidataId: 'Q39', wikidata } },
    global: { mocks: { $t: (key: string) => key } }
  })
}
describe('Wikidata resources', () => {
  it('keeps the QID link for older responses and skips invalid coordinates', () => {
    const view = render({
      descriptions: { it: 'Italia', fr: 'France' },
      coordinates: { latitude: 91, longitude: 8 }
    })
    expect(view.text()).toContain('France')
    expect(view.findAll('a')).toHaveLength(1)
    expect(view.get('a').attributes('href')).toBe('https://www.wikidata.org/wiki/Q39')
  })
  it('encodes article titles and preserves signed coordinates and zeroes', () => {
    const view = render({
      wikipedia: { language: 'fr', title: 'Été #1' },
      coordinates: { latitude: 0, longitude: -8 },
      descriptions: { it: 'prima', en: { value: 'English' } }
    })
    expect(view.text()).toContain('English')
    const urls = view.findAll('a').map(a => a.attributes('href'))
    expect(urls).toContain('https://fr.wikipedia.org/wiki/%C3%89t%C3%A9_%231')
    expect(urls).toContain('https://www.openstreetmap.org/?mlat=0&mlon=-8#map=7/0/-8')
  })
})

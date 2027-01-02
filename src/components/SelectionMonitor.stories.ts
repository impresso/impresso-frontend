import 'dripicons/webfont/webfont.css'
import { expect } from 'storybook/test'
import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { http, HttpResponse } from 'msw'
import SelectionMonitor from './SelectionMonitor.vue'
import { useSelectionMonitorStore } from '@/stores/selectionMonitor'
import records from './previewFixtures.json'

const meta = { component: SelectionMonitor, title: 'Components/Entity monitor' } satisfies Meta<
  typeof SelectionMonitor
>
export default meta
function preview(type: string, id: keyof typeof records): StoryObj<typeof SelectionMonitor> {
  const wikidata = records[id]
  const item = {
    id,
    type,
    label: wikidata.labels.en,
    name: wikidata.labels.en,
    wikidataId: id,
    wikidata
  }
  return {
    play: async ({ canvas }) => {
      const link = await canvas.findByRole('link', { name: 'Wikidata (' + id + ')' })
      await expect(link).toHaveAttribute('href', 'https://www.wikidata.org/wiki/' + id)
      await expect(canvas.getByText(wikidata.descriptions.en)).toBeVisible()
      await expect(canvas.getByRole('link', { name: 'FR' })).toHaveAttribute(
        'href',
        'https://hls-dhs-dss.ch/fr/articles/' + wikidata.hdsId + '/'
      )
      await expect(canvas.getByRole('link', { name: 'Wikipedia (EN)' })).toHaveAttribute(
        'target',
        '_blank'
      )
      await expect(canvas.queryByText(/Previewing:/i)).toBeNull()
      await expect(canvas.getAllByText(wikidata.labels.en)).toHaveLength(1)
      if (type.startsWith('location'))
        await expect(canvas.getByRole('link', { name: 'View on map' })).toHaveAttribute(
          'href',
          expect.stringContaining('mlon=8.231973')
        )
    },
    parameters: {
      msw: {
        handlers: {
          getEntity: http.get('/api/entities/*', () => HttpResponse.json(item)),
          getYearFacetHandler: http.get('/api/search-facets/search', () =>
            HttpResponse.json({
              data: [
                {
                  type: 'year',
                  numBuckets: 70,
                  buckets: Array.from({ length: 70 }, (_, i) => ({
                    count: 1 + ((i * 17) % 43),
                    item: { y: 1910 + i },
                    value: String(1910 + i),
                    id: String(1910 + i)
                  }))
                }
              ],
              total: 1
            })
          )
        }
      }
    },
    render: () => ({
      components: { SelectionMonitor },
      setup() {
        useSelectionMonitorStore().show({ type, item, displayCurrentSearchFilters: true })
      },
      template: '<SelectionMonitor :filters="[]" :start-year="1910" :end-year="1979" />'
    })
  }
}
export const Person = preview('person', 'Q532343')
export const Location = preview('location', 'Q39')
export const Organisation = preview('organisation', 'Q30917')
// Search results pass the plural names used in the content item's named entities
export const PersonFromSearchResult = preview('persons', 'Q532343')
export const LocationFromSearchResult = preview('locations', 'Q39')
export const OrganisationFromSearchResult = preview('organisations', 'Q30917')

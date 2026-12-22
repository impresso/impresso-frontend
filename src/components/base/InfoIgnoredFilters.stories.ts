import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect } from 'storybook/test'
import { http, HttpResponse } from 'msw'
import { getCurrentInstance } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'
import SearchSidebar from '@/components/modules/SearchSidebar.vue'
import InfoIgnoredFilters from './InfoIgnoredFilters.vue'

const general = 'how-search-work-with-search-filters'
const images = 'why-does-the-image-search-have-limited-filters'
const ngrams = 'how-search-ngrams-work-with-search-filters'
const faq = [
  {
    id: general,
    title: 'Why are some of my search filters ignored?',
    summary: 'Ignored filters do not restrict your search results.'
  },
  {
    id: images,
    title: 'Which filters are available in image search?',
    summary: 'Some full-text search filters do not apply to images.'
  },
  {
    id: ngrams,
    title: 'Which filters can I use in the Ngram Viewer?',
    summary: 'Use filters to select the material in which the Ngram Viewer counts words.'
  }
].map(item => ({ ...item, description: ['<p>Full answer</p>'] }))

const meta = {
  component: InfoIgnoredFilters,
  parameters: {
    msw: {
      handlers: [
        http.get(import.meta.env.VITE_FAQ_JSON_URL, () =>
          HttpResponse.json({ en: { groups: [{ title: 'Search Features', faq }] } })
        )
      ]
    }
  },
  decorators: [
    story => ({
      components: { Story: story() },
      setup() {
        const router = createRouter({
          history: createMemoryHistory(),
          routes: [{ path: '/docs', name: 'faq', component: { template: '<div />' } }]
        })
        getCurrentInstance()!.appContext.app.use(router)
      },
      template: '<div style="padding: 2rem; min-height: 32rem"><Story /></div>'
    })
  ]
} satisfies Meta<typeof InfoIgnoredFilters>
export default meta
type Story = StoryObj<typeof meta>

function checkHelp(id: string, filter: string): Story['play'] {
  return async ({ canvas, canvasElement, userEvent }) => {
    await userEvent.click(canvasElement.querySelector<HTMLElement>('.info-button-trigger')!)
    const answer = faq.find(item => item.id === id)!
    await expect(await canvas.findByRole('heading', { name: answer.title })).toBeVisible()
    await expect(canvas.getByText(answer.summary)).toBeVisible()
    await userEvent.click(canvas.getByText('Details'))
    await expect(canvas.getByRole('tooltip')).toHaveTextContent(filter)
    await expect(canvas.getByRole('link', { name: /more info/i })).toHaveAttribute(
      'href',
      '/docs#' + id
    )
  }
}

function sidebar(contextTag: string, id: string): Story {
  return {
    args: { ignoredFilterTypes: ['string'] },
    render: args => ({
      components: { SearchSidebar },
      setup: () => ({ args, contextTag }),
      template:
        '<SearchSidebar :context-tag="contextTag" :ignored-filter-types="args.ignoredFilterTypes"><template #tabs><span>Search</span></template></SearchSidebar>'
    }),
    play: checkHelp(id, 'content item text')
  }
}

export const ImageSearch = sidebar('images', images)
export const TextSearch = sidebar('search', general)
export const NgramViewer = sidebar('search-ngrams', ngrams)

export const InspectAndCompare: Story = {
  args: { ignoredFilterTypes: ['imageTechnique'], showInline: true },
  play: async context => {
    await expect(context.canvas.getByText('Technique')).toBeVisible()
    await checkHelp(general, 'technique')(context)
  }
}

export const NoIgnoredFilters: Story = {
  args: { ignoredFilterTypes: [] },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('.InfoIgnoredFilters')).toBeNull()
  }
}

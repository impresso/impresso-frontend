import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect, waitFor, within } from 'storybook/test'
import { http, HttpResponse } from 'msw'
import { onUnmounted, provide, shallowReactive } from 'vue'
import { createMemoryHistory, createRouter, routeLocationKey, routerKey } from 'vue-router'
import type { ImpressoGlobalMetadata } from '@/models/ImpressoMetadata'
import FaqPage from './FaqPage.vue'
import { faqContent } from '../../.storybook/mockData/faq'

const groups = ['Search', 'Collections', 'Text reuse'].map(title => ({
  title,
  faq: Array.from({ length: 12 }, (_, index) => ({
    id: title.toLowerCase().replace(' ', '-') + '-' + index,
    title: title + ' question ' + (index + 1),
    summary: 'Select another question or scroll through the answers.',
    description:
      '<p style="min-height: 35vh">The current question stays visible in the sidebar.</p>'
  }))
}))

const meta = {
  title: 'Pages/FaqPage',
  component: FaqPage,
  parameters: {
    layout: 'fullscreen',
    msw: {
      handlers: [
        http.get(import.meta.env.VITE_FAQ_JSON_URL, () => HttpResponse.json({ en: { groups } }))
      ]
    }
  },
  render: () => ({
    components: { FaqPage },
    setup() {
      const router = createRouter({
        history: createMemoryHistory(),
        routes: [{ path: '/', name: 'faq', component: FaqPage }]
      })
      const route = shallowReactive({ ...router.currentRoute.value, hash: '#collections-5' })
      provide(routerKey, router)
      provide(routeLocationKey, route)
      const syncHash = () => {
        route.hash = window.location.hash
      }
      window.addEventListener('hashchange', syncHash)
      const env = window as ImpressoGlobalMetadata
      const previous = env.impressoInfo
      const repo = (version: string, name: string) => ({
        version,
        revision: '1234567',
        branch: 'test',
        gitRepoUrl: `https://github.com/impresso/${name}`,
        gitCommitUrl: `https://github.com/impresso/${name}/commit/1234567`,
        gitCommitUrlLabel: `impresso/${name}`
      })
      env.impressoInfo = {
        frontend: repo('1.0', 'impresso-frontend'),
        middleLayer: repo('1.0', 'impresso-middle-layer'),
        project: { repoUrl: 'https://github.com/impresso', repoUrlLabel: 'impresso' }
      }
      onUnmounted(() => {
        window.removeEventListener('hashchange', syncHash)
        env.impressoInfo = previous
      })
    },
    template: '<div style="height: 100vh"><FaqPage /></div>'
  })
} satisfies Meta<typeof FaqPage>

export default meta
type Story = StoryObj<typeof meta>

export const DirectLink: Story = {
  play: async ({ canvasElement }) => {
    await waitFor(() =>
      expect(canvasElement.querySelector('[aria-current="location"]')).toHaveAttribute(
        'href',
        '#collections-5'
      )
    )
  }
}

export const ManualScroll: Story = {
  play: async context => {
    await DirectLink.play?.(context)
    const { canvasElement } = context
    const heading = canvasElement.querySelector('#text-reuse-8')!
    heading.scrollIntoView({ behavior: 'instant' })
    await waitFor(() =>
      expect(canvasElement.querySelector('[aria-current="location"]')).toHaveAttribute(
        'href',
        '#text-reuse-8'
      )
    )
  }
}

export const VersionSection: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole('link', { name: /1\.0/ })).toHaveLength(2)
  }
}

export const NarrowTableOfContents: Story = {
  name: 'Narrow Screen: Table of Contents',
  globals: { viewport: { value: 'mobile1' } },
  play: async ({ canvas, canvasElement, userEvent }) => {
    const toggle = await canvas.findByRole('button', { name: 'Table of Contents' })
    await expect(toggle).toHaveAttribute('aria-expanded', 'false')
    await userEvent.click(toggle)
    await userEvent.click(await canvas.findByRole('link', { name: 'Text reuse question 9' }))
    await waitFor(() => expect(toggle).toHaveAttribute('aria-expanded', 'false'))
    await waitFor(() =>
      expect(canvasElement.querySelector('[aria-current="location"]')).toHaveAttribute(
        'href',
        '#text-reuse-8'
      )
    )
  }
}

const chart =
  'data:image/svg+xml,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="200"><rect width="400" height="200" fill="#eee"/><circle cx="200" cy="100" r="90" fill="#ffeb78"/></svg>'
  )
const wideContent = {
  title: 'Search Features',
  faq: [
    {
      id: 'relative-vs-absolute-year-graph',
      title: 'What is the difference between SUM and %?',
      summary: 'SUM counts matching items. % gives their share of all items.',
      description: [
        '<table class="table table-sm"><thead><tr><th>Year</th><th>Matching items</th><th>All indexed items</th><th>Percentage</th></tr></thead><tbody><tr><td>1918</td><td>200</td><td>10,000</td><td>2%</td></tr></tbody></table>',
        '<p>https://example.org/averylongunbrokenidentifierthatshouldwrapwithintheanswercolumnonphones</p>',
        // The published feed supplies the responsive image styles.
        `<img alt="Example chart" src="${chart}" style="width: 400px; max-width: 100%; height: auto; aspect-ratio: 400 / 200;">`
      ]
    }
  ]
}

export const NarrowScreen: Story = {
  globals: { viewport: { value: 'mobile1' } },
  parameters: {
    msw: {
      handlers: [
        http.get(import.meta.env.VITE_FAQ_JSON_URL, () =>
          HttpResponse.json({ en: { groups: [wideContent] } })
        )
      ]
    }
  },
  play: async ({ canvas }) => {
    const table = await canvas.findByRole('table')
    const pane = table.closest('#faq-items')!.parentElement!
    await expect(pane.scrollWidth).toBeLessThanOrEqual(pane.clientWidth)
    await expect(table.offsetWidth).toBeLessThanOrEqual(table.parentElement!.clientWidth)
    // Words stay whole: the year is on a single line.
    const year = document.createRange()
    year.selectNodeContents(canvas.getByRole('cell', { name: '1918' }))
    await expect(year.getClientRects()).toHaveLength(1)
  }
}

const withNavigation = {
  msw: {
    handlers: [
      http.get(import.meta.env.VITE_FAQ_JSON_URL, () => HttpResponse.json({ en: faqContent }))
    ]
  }
}

const inSidebar = async (canvas: ReturnType<typeof within>, name: string) =>
  within(await canvas.findByRole('navigation', { name: 'Questions' })).findByRole('link', { name })

export const WithNavigation: Story = {
  parameters: withNavigation,
  play: async ({ canvas, canvasElement, userEvent }) => {
    const link = await inSidebar(canvas, 'Detecting text reuse')
    await userEvent.click(link)
    await waitFor(() => expect(link).toHaveAttribute('aria-current', 'location'))
    // The version is the last question of the help section.
    await expect(
      canvas.getByRole('heading', { name: 'Which version of Impresso am I using?' })
    ).toBeInTheDocument()
    await expect(canvasElement.querySelectorAll('.faq-section')).toHaveLength(6)
  }
}

export const ShortcutIntoAnAnswer: Story = {
  parameters: withNavigation,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(await inSidebar(canvas, 'Add similar words'))
    // The question that contains the instructions is the current one.
    const question = await inSidebar(canvas, 'Word embeddings and similar words')
    await waitFor(() => expect(question).toHaveAttribute('aria-current', 'location'))
  }
}

export const SearchResults: Story = {
  parameters: withNavigation,
  play: async ({ canvas, canvasElement, userEvent }) => {
    await inSidebar(canvas, 'Detecting text reuse')
    await userEvent.keyboard('/')
    const field = canvas.getByRole('textbox', { name: 'Search documentation' })
    await expect(field).toHaveFocus()
    await userEvent.keyboard('why are two passages grouped together')
    const first = await waitFor(() => {
      const link = canvasElement.querySelector('.FaqNavigation ol a')
      expect(link).toHaveTextContent('Detecting text reuse')
      return link!
    })
    await userEvent.click(first)
    await waitFor(() => expect(first).toHaveAttribute('aria-current', 'location'))
  }
}

export const NoSearchResults: Story = {
  parameters: withNavigation,
  play: async ({ canvas, userEvent }) => {
    await inSidebar(canvas, 'Detecting text reuse')
    const field = canvas.getByRole('textbox', { name: 'Search documentation' })
    await userEvent.type(field, 'xylophone')
    await expect(await canvas.findByText('No questions found')).toBeVisible()
    await expect(canvas.getByText('Try fewer or different words.')).toBeVisible()
  }
}

export const SearchCleared: Story = {
  parameters: withNavigation,
  play: async context => {
    await NoSearchResults.play?.(context)
    const { canvas, userEvent } = context
    await userEvent.keyboard('{Escape}')
    await expect(await inSidebar(canvas, 'Detecting text reuse')).toBeVisible()
  }
}

export const NarrowEscape: Story = {
  name: 'Narrow Screen: Escape closes the table of contents',
  globals: { viewport: { value: 'mobile1' } },
  parameters: withNavigation,
  play: async ({ canvas, userEvent }) => {
    const toggle = await canvas.findByRole('button', { name: 'Table of Contents' })
    await userEvent.click(toggle)
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(toggle).toHaveAttribute('aria-expanded', 'false'))
    // The focused link disappears, so the focus returns to the button.
    await userEvent.click(toggle)
    const link = await inSidebar(canvas, 'Detecting text reuse')
    link.focus()
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(link).not.toBeVisible())
    await expect(toggle).toHaveFocus()
  }
}

export const NarrowSearch: Story = {
  name: 'Narrow Screen: Search',
  globals: { viewport: { value: 'mobile1' } },
  parameters: withNavigation,
  play: async ({ canvas, canvasElement, userEvent }) => {
    const toggle = await canvas.findByRole('button', { name: 'Table of Contents' })
    const field = canvas.getByRole('textbox', { name: 'Search documentation' })
    // Typing opens the results, and choosing one shows the answer.
    await userEvent.type(field, 'why are two passages grouped together')
    await waitFor(() => expect(toggle).toHaveAttribute('aria-expanded', 'true'))
    await expect(toggle).toHaveTextContent('Questions found')
    const results = within(canvas.getByRole('navigation', { name: 'Questions' }))
    const first = results.getAllByRole('link')[0]
    await expect(first).toHaveTextContent('Detecting text reuse')
    await userEvent.click(first)
    await waitFor(() => expect(toggle).toHaveAttribute('aria-expanded', 'false'))
    const heading = canvasElement.querySelector(first.getAttribute('href')!)
    await waitFor(() => expect(heading).toBeVisible())
    // Leaving the search closes the sidebar.
    await userEvent.type(field, ' x')
    await waitFor(() => expect(toggle).toHaveAttribute('aria-expanded', 'true'))
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(toggle).toHaveAttribute('aria-expanded', 'false'))
    await expect(toggle).toHaveTextContent('Table of Contents')
  }
}

export const SectionLink: Story = {
  parameters: withNavigation,
  play: async ({ canvas, canvasElement, userEvent }) => {
    // Go back to the start of a section from its last question.
    await userEvent.click(await inSidebar(canvas, 'Detecting text reuse'))
    const section = canvasElement.querySelector('#section-data-processing-and-semantic-enrichment')!
    const pane = canvasElement.querySelector('#faq-items')!.parentElement!
    const offset = () => section.getBoundingClientRect().top - pane.getBoundingClientRect().top
    await waitFor(() => expect(offset()).toBeLessThan(-50))
    window.location.hash = section.id
    await waitFor(() => expect(Math.abs(offset())).toBeLessThan(2))
  }
}

import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { getCurrentInstance } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'
import { expect, waitFor, within } from 'storybook/test'
import { http, HttpResponse } from 'msw'
import TheHeader from './TheHeader.vue'
import User from '@/models/User'
import { ViewFeedback } from '@/constants'
import pinia from '@/plugins/pinia'
import { useFeaturesStore } from '@/stores/features'
import { useNotificationsStore, type ErrorMessage } from '@/stores/notifications'
import { useUserStore } from '@/stores/user'
import { useViewsStore } from '@/stores/views'

const page = { template: '<div />' }
const routes = [
  'home',
  'search',
  'searchImages',
  'searchNgrams',
  'sources',
  'compare',
  'textReuseOverview',
  'collections',
  'faq',
  'plans',
  'login',
  'register',
  'user',
  'passwordReset'
].map(name => ({ name, path: name === 'home' ? '/' : `/${name}`, component: page }))

/** The header with a router, for a guest or for a signed-in user. */
const renderFor =
  (user: User | null, errors: ErrorMessage[] = []) =>
  () => ({
    components: { TheHeader },
    setup() {
      const router = createRouter({ history: createMemoryHistory(), routes })
      void router.push('/')
      getCurrentInstance()?.appContext.app.use(router)
      useUserStore().userData = user
      useViewsStore().view = null
      useNotificationsStore().errorMessages = errors
    },
    template: '<div id="app-header" style="position: relative; height: 100vh"><TheHeader /></div>'
  })

/**
 * The bar at the top of every page. Below 992 px its entries move into one menu, together
 * with "Send feedback", whose tab at the edge of the window is hidden there.
 */
const meta = {
  component: TheHeader,
  parameters: {
    layout: 'fullscreen',
    msw: {
      handlers: [
        http.get('/api/jobs', () =>
          HttpResponse.json({ data: [], pagination: { total: 0, limit: 4, offset: 0 } })
        )
      ]
    }
  },
  render: renderFor(null)
} satisfies Meta<typeof TheHeader>

export default meta
type Story = StoryObj<typeof meta>

export const WideScreen: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole('button', { name: 'Menu' })).not.toBeInTheDocument()
    await expect(canvas.getByRole('button', { name: 'Explore' })).toBeVisible()
    await expect(canvas.queryByText('Send feedback')).not.toBeVisible()
  }
}

export const NarrowScreen: Story = {
  globals: { viewport: { value: 'mobile1' } },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Menu' })).toHaveAttribute(
      'aria-expanded',
      'false'
    )
    await expect(canvas.queryByRole('button', { name: 'Explore' })).not.toBeInTheDocument()
  }
}

export const NarrowScreenMenuOpen: Story = {
  globals: { viewport: { value: 'mobile1' } },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Menu' }))
    // The label of "Search" is a link in the bar. Here it must only unfold the entries.
    await userEvent.click(canvas.getAllByText('Search')[0])
    await expect(canvas.getByRole('link', { name: 'Search images' })).toBeVisible()
    await expect(canvas.getByRole('button', { name: 'Close' })).toBeVisible()
  }
}

const johnDoe = new User({
  uid: '1',
  username: 'johndoe',
  firstname: 'John',
  lastname: 'Doe',
  pattern: ['#664562', '#FF3212', '#123456']
})

export const NarrowScreenSignedIn: Story = {
  globals: { viewport: { value: 'mobile1' } },
  render: renderFor(johnDoe),
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Menu' }))
    await expect(canvas.getByText('Collections')).toBeVisible()
    await userEvent.click(canvas.getByText('John Doe'))
    await expect(canvas.getByText('Profile')).toBeVisible()
  }
}

export const NarrowScreenOutsideLink: Story = {
  name: 'Narrow Screen: a link to another site closes the menu',
  globals: { viewport: { value: 'mobile1' } },
  render: renderFor(johnDoe),
  play: async ({ canvas, userEvent }) => {
    const toggle = canvas.getByRole('button', { name: 'Menu' })
    await userEvent.click(toggle)
    await userEvent.click(canvas.getByText('John Doe'))
    const link = canvas.getByRole('menuitem', { name: /Discord/ })
    // Stay in the story instead of opening the site.
    link.addEventListener('click', event => event.preventDefault())
    await userEvent.click(link)
    await waitFor(() => expect(toggle).toHaveAttribute('aria-expanded', 'false'))
  }
}

export const NarrowScreenTasks: Story = {
  name: 'Narrow Screen: Tasks',
  globals: { viewport: { value: 'mobile1' } },
  parameters: {
    msw: {
      handlers: [
        http.get('/api/jobs', () =>
          HttpResponse.json({
            data: [
              {
                id: 200,
                type: 'EXP',
                status: 'DON',
                description: 'Export of 8 selected articles about the Gotthard railway',
                creationDate: '2026-12-01T10:00:00Z',
                lastModifiedDate: '2026-12-01T10:05:00Z',
                extra: { progress: 1, total: 8 }
              }
            ],
            pagination: { total: 1, limit: 4, offset: 0 }
          })
        )
      ]
    }
  },
  render: renderFor(johnDoe),
  play: async ({ canvas, canvasElement, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Menu' }))
    await userEvent.click(canvas.getByRole('button', { name: /Tasks/ }))
    await expect(await canvas.findByText(/Gotthard railway/)).toBeVisible()
    const menu = canvasElement.querySelector('.TheHeader__menu')!
    await expect(menu.scrollWidth).toBeLessThanOrEqual(menu.clientWidth)
  }
}

export const NarrowScreenEscape: Story = {
  name: 'Narrow Screen: Escape closes the menu',
  globals: { viewport: { value: 'mobile1' } },
  play: async ({ canvas, userEvent }) => {
    const toggle = canvas.getByRole('button', { name: 'Menu' })
    await userEvent.click(toggle)
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(toggle).toHaveAttribute('aria-expanded', 'false'))
    await expect(toggle).toHaveFocus()
  }
}

export const NarrowScreenFeedback: Story = {
  name: 'Narrow Screen: Send feedback',
  globals: { viewport: { value: 'mobile1' } },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Menu' }))
    await userEvent.click(canvas.getByText('Send feedback'))
    await expect(useViewsStore().view).toBe(ViewFeedback)
    await expect(canvas.getByRole('button', { name: 'Menu' })).toBeVisible()
  }
}

export const NarrowScreenError: Story = {
  name: 'Narrow Screen: error with a long ID',
  globals: { viewport: { value: 'mobile1' } },
  render: renderFor(null, [
    {
      id: '7420df63-cbb3-4e5d-b9e4-f967bbfe2aa2',
      name: 'TypeError',
      message: 'Failed to fetch the search results',
      route: []
    } as unknown as ErrorMessage
  ]),
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.getByRole('alert')).toBeVisible()
    await expect(canvasElement.scrollWidth).toBeLessThanOrEqual(canvasElement.clientWidth)
  }
}

export const NarrowScreenInfoButton: Story = {
  name: 'Narrow Screen: an information button keeps the menu open',
  globals: { viewport: { value: 'mobile1' } },
  render: renderFor(johnDoe),
  beforeEach: () => {
    const store = useFeaturesStore(pinia)
    const before = store.features
    store.setFeatureEnabled('enableUserCollection', false)
    return () => store.setFeatures(before)
  },
  play: async ({ canvas, canvasElement, userEvent }) => {
    const toggle = canvas.getByRole('button', { name: 'Menu' })
    await userEvent.click(toggle)
    await userEvent.click(canvasElement.querySelector('.info-button-trigger')!)
    await expect(
      await within(document.body).findByText(/Collections are temporarily unavailable/)
    ).toBeVisible()
    await expect(toggle).toHaveAttribute('aria-expanded', 'true')
  }
}

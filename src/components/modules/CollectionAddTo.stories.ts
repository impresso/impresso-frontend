import { BaseFindResponse } from '@/models/generated/app/responses'
import { Collection } from '@/models/generated/canonical'
import { expect, fn, waitFor } from 'storybook/test'
import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { http, HttpResponse } from 'msw'
import { vueRouter } from 'storybook-vue3-router'
import CollectionAddTo from './CollectionAddTo.vue'
import { ItemWithCollections } from './CollectionAddToList.vue'
import pinia from '@/plugins/pinia'
import { useUserStore } from '@/stores/user'

// Handlers for empty collections state
const emptyCollectionsHandler = http.get('/api/collections', () => {
  return HttpResponse.json({
    total: 0,
    limit: 25,
    skip: 0,
    data: []
  })
})

// Handler for loading state (delayed response)
const loadingCollectionsHandler = http.get('/api/collections', () => {
  return new Promise(resolve => {
    setTimeout(() => {
      resolve(
        HttpResponse.json({
          pagination: {
            total: 1,
            limit: 25,
            offset: 0
          },
          data: [
            {
              id: 'coll1',
              title: 'My Research Collection',
              description: 'A collection for research purposes',
              accessLevel: 'private' as const,
              createdAt: '2024-01-01T00:00:00Z',
              updatedAt: '2024-01-15T00:00:00Z',
              totalItems: 25,
              creatorId: 'researcher'
            }
          ] satisfies Collection[]
        } satisfies BaseFindResponse)
      )
    }, 2000)
  })
})

// Handlers for error states
const errorCollectionsHandlers = [
  http.get('/api/collections', () => {
    return HttpResponse.json({ error: 'Collections service unavailable' }, { status: 503 })
  }),
  http.post('/api/collections', () => {
    return HttpResponse.json({ error: 'Cannot create collection' }, { status: 500 })
  })
]

// Handler for logged out user
const loggedOutHandler = http.get('/api/me', () => {
  return HttpResponse.json({ error: 'Not authenticated' }, { status: 401 })
})

const meta: Meta<typeof CollectionAddTo> = {
  component: CollectionAddTo,
  title: 'Components/Modules/CollectionAddTo',
  tags: ['autodocs'],
  parameters: {},

  render: args => {
    return {
      components: { CollectionAddTo },
      setup() {
        return { args }
      },
      template: '<CollectionAddTo  v-bind="args" />'
    }
  },
  decorators: [
    vueRouter([
      {
        name: 'login',
        path: '/login',
        redirect: '/nothing',
        beforeEnter: fn(() => false)
      }
    ])
  ]
}

export default meta
type Story = StoryObj<typeof CollectionAddTo>

// Mock items data
const mockSingleItem: ItemWithCollections[] = [
  {
    itemId: 'article-123',
    collectionIds: ['coll1'] // Already in "My Research Collection"
  }
]

const mockMultipleItems: ItemWithCollections[] = [
  {
    itemId: 'article-123',
    collectionIds: ['coll1'] // In "My Research Collection"
  },
  {
    itemId: 'article-456',
    collectionIds: ['coll2'] // In "Historical Articles"
  },
  {
    itemId: 'article-789',
    collectionIds: ['coll1', 'coll2'] // In both collections
  }
]

const mockNoCollectionsItems: ItemWithCollections[] = [
  {
    itemId: 'article-999',
    collectionIds: [] // Not in any collection
  }
]

export const Default: Story = {
  args: {
    items: mockSingleItem,
    text: 'Add to Collection'
  }
}

export const MultipleItems: Story = {
  args: {
    items: mockMultipleItems,
    text: 'Add 3 items'
  }
}

export const NoCollectionsAssigned: Story = {
  args: {
    items: mockNoCollectionsItems,
    text: 'Add to Collection'
  }
}

export const CustomButtonText: Story = {
  args: {
    items: mockSingleItem,
    text: 'Save to my collections'
  }
}

export const LoggedOutUser: Story = {
  args: {
    items: mockSingleItem,
    text: 'Add to Collection'
  },
  parameters: {
    msw: {
      handlers: [loggedOutHandler]
    }
  }
}

export const LoadingCollections: Story = {
  args: {
    items: mockSingleItem,
    text: 'Add to Collection'
  },
  parameters: {
    msw: {
      handlers: [loadingCollectionsHandler]
    }
  }
}

export const EmptyCollections: Story = {
  args: {
    items: mockSingleItem,
    text: 'Add to Collection'
  },
  parameters: {
    msw: {
      handlers: [emptyCollectionsHandler]
    }
  }
}

export const FailingAPIResponses: Story = {
  args: {
    items: mockSingleItem,
    text: 'Add to Collection'
  },
  parameters: {
    msw: {
      handlers: errorCollectionsHandlers
    }
  }
}

export const WithSearchFiltering: Story = {
  args: {
    items: mockMultipleItems,
    text: 'Add to Collection'
  },
  parameters: {
    docs: {
      description: {
        story: 'Type "Historical" or "Swiss" in the search box to see filtering in action'
      }
    }
  }
}

export const CreateNewCollection: Story = {
  args: {
    items: mockSingleItem,
    text: 'Add to Collection',
    initialIsOpen: true
  },
  parameters: {
    docs: {
      description: {
        story:
          'Type a new collection name (3+ characters) and click "Create new" to test collection creation'
      }
    }
  }
}

const namePlaceholder = '... type or pick a collection name'
const foundCollections = ['Historical Articles', 'Swiss Politics'].map((title, i) => ({
  id: `coll${i + 2}`,
  title,
  description: '',
  accessLevel: 'private' as const,
  createdAt: '2024-01-10T00:00:00Z',
  updatedAt: '2024-01-20T00:00:00Z',
  totalItems: 42,
  creatorId: 'researcher'
})) satisfies Collection[]

const signIn = () => {
  const userStore = useUserStore(pinia)
  const before = userStore.userData
  userStore.userData = { username: 'johndoe' } as unknown as typeof before
  return () => {
    userStore.userData = before
  }
}

/** Like the API, rejects an empty term and finds collections by title. */
const findByTermHandler = http.get('/api/collections', ({ request }) => {
  const term = new URL(request.url).searchParams.get('term')?.toLowerCase()
  if (term === '') return HttpResponse.json({ message: 'Error' }, { status: 400 })
  const data = foundCollections.filter(c => c.title.toLowerCase().includes(term ?? ''))
  return HttpResponse.json({
    data,
    pagination: { total: data.length, limit: 10, offset: 0 }
  } satisfies BaseFindResponse)
})

/** Clearing the name lists all collections again, without an error. */
export const ClearedName: Story = {
  args: { items: mockNoCollectionsItems, text: 'Add to Collection' },
  parameters: { msw: { handlers: [findByTermHandler] } },
  beforeEach: signIn,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(await canvas.findByRole('button', { name: 'Add to Collection' }))
    await canvas.findByText('Swiss Politics')
    const input = canvas.getByPlaceholderText(namePlaceholder)
    await userEvent.type(input, 'hist')
    await waitFor(() => expect(canvas.queryByText('Swiss Politics')).toBeNull())
    await userEvent.clear(input)
    await canvas.findByText('Swiss Politics')
    await expect(canvas.queryByRole('alert')).toBeNull()
  }
}

/** The error of a failed request disappears with the next one that works. */
export const RecoversFromError: Story = {
  args: { items: mockNoCollectionsItems, text: 'Add to Collection' },
  parameters: {
    msw: {
      handlers: [
        http.get(
          '/api/collections',
          () => HttpResponse.json({ message: 'Unavailable' }, { status: 503 }),
          { once: true }
        ),
        findByTermHandler
      ]
    }
  },
  beforeEach: signIn,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(await canvas.findByRole('button', { name: 'Add to Collection' }))
    await expect(await canvas.findByRole('alert')).toHaveTextContent('Unavailable')
    await userEvent.type(canvas.getByPlaceholderText(namePlaceholder), 'Swiss')
    await canvas.findByText('Swiss Politics')
    await expect(canvas.queryByRole('alert')).toBeNull()
  }
}

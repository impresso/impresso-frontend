import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { http, HttpResponse } from 'msw'
import { getCurrentInstance } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'

import SearchImages from '@/pages/SearchImages.vue'
import { useUserStore } from '@/stores/user'
import { expect, screen, waitFor } from 'storybook/test'
import { MockImages } from '.storybook/mockData/images'

const findImagesHandler = http.get('/api/images', async ({ request }) => {
  const url = new URL(request.url)
  const limit = parseInt(url.searchParams.get('limit') || '12', 10)
  const offset = parseInt(url.searchParams.get('offset') || '0', 10)
  await new Promise(resolve => setTimeout(resolve, 250))
  const items = MockImages.slice(offset, offset + limit)
  return HttpResponse.json({
    data: items,
    pagination: {
      total: MockImages.length,
      offset,
      limit
    }
  })
})

const findImagesEmptyHandler = http.get('/api/images', async () => {
  await new Promise(resolve => setTimeout(resolve, 250))
  return HttpResponse.json({
    data: [],
    pagination: { total: 0, offset: 0, limit: 12 }
  })
})

const getImageHandler = http.get('/api/images/:id', async ({ params }) => {
  const { id } = params
  const image = MockImages.find(i => i.id === id) ?? MockImages[0]
  return HttpResponse.json(image)
})

const findSearchFacetsImagesHandler = http.get('/api/search-facets/images', async () => {
  await new Promise(resolve => setTimeout(resolve, 200))
  return HttpResponse.json({
    data: [],
    pagination: { total: 0, offset: 0, limit: 0 }
  })
})

/**
 * Installs the router of the app in the story, because the page uses `useRoute`.
 */
const withRoute = (initialRoute: string) => () => ({
  setup() {
    const router = createRouter({
      history: createMemoryHistory(),
      // The page and its sidebar link to these routes.
      routes: [
        ['home', '/'],
        ['searchImages', '/search/images'],
        ['search', '/search'],
        ['searchNgrams', '/search/ngrams'],
        ['faq', '/faq'],
        ['newspaper', '/newspaper/:newspaper_id'],
        ['contentItem', '/content-item/:content_item_id'],
        ['viewImageFacsimile', '/image/:image_id'],
        ['issue-viewer', '/issue/:issueUid?']
      ].map(([name, path]) => ({ name, path, component: { template: '<div />' } }))
    })
    getCurrentInstance()!.appContext.app.use(router)
    router.push(initialRoute)
  },
  template: '<story />'
})
const similarToRoute = `/search/images?similarTo=${MockImages[0].id}`

const meta: Meta<typeof SearchImages> = {
  title: 'Pages/SearchImages',
  component: SearchImages,
  tags: ['autodocs'],
  parameters: {
    layout: 'fullscreen',
    msw: {
      handlers: [findImagesHandler, getImageHandler, findSearchFacetsImagesHandler]
    }
  }
}

export default meta
type Story = StoryObj<typeof meta>

/**
 * Default story: paginated grid of mock images with the standard toolbar and
 * sidebar. Uses MSW to stub the `/api/images` and `/api/search-facets/images`
 * endpoints.
 */
export const Default: Story = {
  decorators: [withRoute('/search/images')]
}

const yearFacetHandler = http.get('/api/search-facets/images', ({ request }) => {
  const { searchParams } = new URL(request.url)
  if (![...searchParams.values()].includes('year')) return HttpResponse.json({ data: [] })
  // Like the API: the years with the most images come first, 10 unless a limit is given.
  const buckets = Array.from({ length: 200 }, (_, i) => 1820 + i)
    .map(year => ({ value: year, count: 5000 - Math.abs(year - 1934) * 20, item: { y: year } }))
    .sort((a, b) => b.count - a.count)
    .slice(0, Number(searchParams.get('limit') ?? 10))
  return HttpResponse.json({ data: [{ type: 'year', numBuckets: 200, buckets }] })
})

/**
 * The publication date chart covers all years with images, not only the 10 years
 * with the most images.
 */
export const AllYearsInTimeline: Story = {
  parameters: {
    msw: { handlers: [findImagesHandler, getImageHandler, yearFacetHandler] }
  },
  decorators: [withRoute('/search/images')],
  play: async ({ canvas }) => {
    await expect(await canvas.findByText('1820', {}, { timeout: 5000 })).toBeVisible()
    await expect(canvas.getByText('2000')).toBeVisible()
  }
}

/**
 * A category the user filters by is also shown for possible non-image regions,
 * because it explains why the image was found.
 */
export const FilteredByVisualCategory: Story = {
  args: {
    filtersWithItems: [
      {
        type: 'imageContentType',
        context: 'include',
        op: 'OR',
        q: ['human_rep_scene'],
        items: [{ id: 'human_rep_scene', label: 'Scene with people' }]
      }
    ] as unknown as NonNullable<Story['args']>['filtersWithItems']
  },
  decorators: [withRoute('/search/images')],
  play: async ({ canvas }) => {
    const [region] = await canvas.findAllByText('Possible non-image region')
    const card = region.closest<HTMLElement>('.ImageContentItem')
    await expect(card).toHaveTextContent('Scene with people')
    await expect(card).not.toHaveTextContent('Photographic')
  }
}

/**
 * Captions cannot be searched for two groups of alternatives, so the search box
 * says so instead of searching for any of the words.
 */
export const UnsupportedOperators: Story = {
  parameters: {
    msw: {
      handlers: [
        findImagesHandler,
        getImageHandler,
        findSearchFacetsImagesHandler,
        http.get('/api/suggestions', () => HttpResponse.json({ data: [] }))
      ]
    }
  },
  decorators: [withRoute('/search/images')],
  play: async ({ canvas, userEvent }) => {
    const input = await canvas.findByTestId('autocomplete-input')
    await userEvent.type(input, '(bicyclette OR velo) AND (paris OR zurich){Enter}')
    await expect(await canvas.findByRole('alert')).toHaveTextContent('is not supported')
    await expect(input).toHaveValue('(bicyclette OR velo) AND (paris OR zurich)')
  }
}

/**
 * Empty results story: exercises the "no images found" state (empty grid and
 * hidden pagination footer).
 */
export const NoResults: Story = {
  parameters: {
    msw: {
      handlers: [findImagesEmptyHandler, getImageHandler, findSearchFacetsImagesHandler]
    }
  },
  decorators: [withRoute('/search/images')]
}

/**
 * Similar-to story: pre-selects a `similarTo` query parameter so the sidebar
 * shows the similar-image preview banner and the toolbar switches to the
 * "sort by similarity" state.
 */
export const SimilarTo: Story = {
  decorators: [withRoute(similarToRoute)],
  play: async ({ canvas, userEvent }) => {
    await expect(
      await canvas.findByText(`The ${MockImages.length} images most similar to the selected image`)
    ).toBeVisible()
    await userEvent.click(canvas.getByRole('button', { name: 'How are similar results chosen?' }))
    await expect(screen.getByRole('tooltip')).toBeVisible()
  }
}

/**
 * The selected image is shown between the search field and the filter pills,
 * because it is combined with the filters.
 */
export const SimilarToWithFilters: Story = {
  args: {
    filtersWithItems: [
      {
        type: 'mediaSource',
        context: 'include',
        op: 'OR',
        q: ['luxwort'],
        items: [{ id: 'luxwort', name: 'Luxemburger Wort' }]
      }
    ] as unknown as NonNullable<Story['args']>['filtersWithItems']
  },
  decorators: [withRoute(similarToRoute)],
  play: async ({ canvas }) => {
    const selectedImage = await canvas.findByText('Similar to this image')
    const pill = await canvas.findByTestId('search-pill-mediaSource')
    const searchField = canvas.getAllByRole('textbox')[0]
    const isBefore = (a: Element, b: Element) =>
      Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING)
    await expect(isBefore(searchField, selectedImage)).toBe(true)
    await expect(isBefore(selectedImage, pill)).toBe(true)
    await expect(
      (await canvas.findAllByRole('button', { name: /retrieve similar images/i })).length
    ).toBeGreaterThan(0)
  }
}

const getImageWithEmbeddingsHandler = (embeddings: string[]) =>
  http.get('/api/images/:id', ({ params }) => {
    const image = MockImages.find(i => i.id === params.id) ?? MockImages[0]
    return HttpResponse.json({ ...image, embeddings })
  })

/**
 * The method used to compare images can be changed next to the order. The
 * choice is kept in the `similarityModel` query parameter.
 */
export const SimilarToWithAnotherModel: Story = {
  parameters: {
    msw: {
      handlers: [
        findImagesHandler,
        getImageWithEmbeddingsHandler(['dinov2-1024:ZGlubw==', 'siglip2-768:c2lnbGlw']),
        findSearchFacetsImagesHandler
      ]
    }
  },
  decorators: [withRoute(similarToRoute)],
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(await canvas.findByRole('button', { name: /DINOv2/ }))
    await userEvent.click(await canvas.findByRole('menuitem', { name: /SigLIP 2/ }))
    await expect(await canvas.findByRole('button', { name: /SigLIP 2/ })).toBeVisible()
    await waitFor(() => expect(canvas.getByText(MockImages[0].caption!)).toBeVisible())
  }
}

/**
 * The image has no embedding for the selected method, so there is nothing to
 * compare it with.
 */
export const SimilarToWithoutEmbedding: Story = {
  parameters: {
    msw: {
      handlers: [
        findImagesHandler,
        getImageWithEmbeddingsHandler(['dinov2-1024:ZGlubw==']),
        findSearchFacetsImagesHandler
      ]
    }
  },
  decorators: [withRoute(similarToRoute)],
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(await canvas.findByRole('button', { name: /DINOv2/ }))
    await userEvent.click(await canvas.findByRole('menuitem', { name: /OpenCLIP/ }))
    await expect(await canvas.findByText(/No similar images found/)).toBeVisible()
  }
}

const describedRoute = '/search/images?description=a crowd in front of a train station'

type UserData = ReturnType<typeof useUserStore>['userData']

const withUser = (userData: UserData) => () => ({
  setup() {
    useUserStore().userData = userData
  },
  template: '<story />'
})

/** Images found with a description instead of words in their captions. */
export const Described: Story = {
  parameters: {
    msw: {
      handlers: [
        http.post('/api/tools/embedder/text', () =>
          HttpResponse.json({ embedding: 'siglip2-768:AAAA' })
        ),
        findImagesHandler,
        findSearchFacetsImagesHandler
      ]
    }
  },
  decorators: [withUser({ username: 'reader' } as unknown as UserData), withRoute(describedRoute)],
  play: async ({ canvas }) => {
    await expect(await canvas.findByText(/images that best match/)).toBeVisible()
    await expect(canvas.getByRole('button', { name: /SigLIP 2/ })).toBeVisible()
  }
}

/** A shared link with a description, opened without logging in. */
export const DescribedLoggedOut: Story = {
  decorators: [withUser(false), withRoute(describedRoute)],
  play: async ({ canvas }) => {
    await expect(await canvas.findByText(/Log in to see the images/)).toBeVisible()
    await expect(canvas.queryByText(/no images found/i)).toBeNull()
  }
}

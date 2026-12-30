import type { Meta, StoryObj } from '@storybook/vue3-vite'
import IIIFFragment from './IIIFFragment.vue'
import { defaultAuthCondition } from '@/util/imageAuth'
import { http, HttpResponse } from 'msw'
import { expect, waitFor } from 'storybook/test'

// Define the component metadata
const meta: Meta<typeof IIIFFragment> = {
  title: 'Components/IIIFFragment',
  component: IIIFFragment,
  tags: ['autodocs'],
  argTypes: {
    iiif: {
      control: 'text',
      description: 'IIIF root URL'
    },
    fitToRegions: {
      control: 'boolean',
      description: 'Whether to fit the image to the regions'
    },
    size: {
      control: 'text',
      description: 'IIIF size parameter'
    },
    scale: {
      control: 'number',
      description: 'Scale down size parameter when printing image'
    },
    coords: {
      control: 'object',
      description: 'IIIF coordinates parameter'
    },
    regions: {
      control: 'object',
      description: 'Array of regions to highlight on the image'
    },
    matches: {
      control: 'object',
      description: 'Array of matches'
    },
    coordMinArea: {
      control: 'number',
      description: 'Minimum area of coordinates in square pixels'
    },
    authCondition: {
      description: 'Function to determine if authentication is required'
    }
  },
  parameters: {
    docs: {
      description: {
        component:
          'A component for displaying IIIF images with support for regions highlighting and authentication.'
      }
    }
  }
}

export default meta

type Story = StoryObj<typeof IIIFFragment>

const level1Url = 'https://www.scriptorium.ch/api/iiif-img/v3/4403740/info.json'
const level2Url =
  'https://iiif.eluxemburgensia.lu/image/iiif/3/ark:70795%2fzstfvp%2fpages%2f4/info.json'

// Basic story with default values
export const Default: Story = {
  args: {
    iiif: level2Url,
    fitToRegions: false,
    size: 'max',
    scale: 1,
    authCondition: defaultAuthCondition
  }
}

// Story with regions highlighted
export const WithRegions: Story = {
  args: {
    iiif: level2Url,
    fitToRegions: true,
    size: 'max',
    scale: 1,
    regions: [
      {
        coords: { x: 100, y: 100, w: 300, h: 200 }
      },
      {
        coords: { x: 500, y: 200, w: 200, h: 150 }
      }
    ],
    authCondition: defaultAuthCondition
  }
}

// Story with specific coordinates
export const WithCoordinates: Story = {
  args: {
    iiif: level2Url,
    size: 'max',
    scale: 1,
    coords: { x: 200, y: 150, w: 400, h: 300 },
    authCondition: defaultAuthCondition
  }
}

// Story with scaled down image
export const Scaled: Story = {
  args: {
    iiif: level2Url,
    size: 'max',
    scale: 0.5,
    authCondition: defaultAuthCondition
  }
}

export const Level1: Story = {
  args: {
    iiif: level1Url,
    fitToRegions: false,
    size: '!496,480',
    scale: 1,
    authCondition: () => false
  }
}

// A tall article on a level1 server that refuses images larger than 800 pixels per side
export const Level1TallRegion: Story = {
  parameters: {
    msw: {
      handlers: [
        http.get('/level1-page/info.json', () =>
          HttpResponse.json({
            width: 1261,
            height: 2007,
            sizes: [
              { width: 150, height: 239 },
              { width: 300, height: 477 },
              { width: 450, height: 716 }
            ],
            profile: 'level1'
          })
        ),
        http.get('/level1-page/:region/:size/0/default.jpg', ({ params }) => {
          const [, , w, h] = String(params.region).split(',').map(Number)
          const [width, height] = String(params.size).split(',').map(Number)
          const scale = width ? width / w : height / h
          const [outW, outH] = [Math.round(w * scale), Math.round(h * scale)]
          if (outW > 800 || outH > 800) return new HttpResponse(null, { status: 400 })
          return new HttpResponse(
            `<svg xmlns="http://www.w3.org/2000/svg" width="${outW}" height="${outH}"><rect width="100%" height="100%" fill="#e8e2d0"/><text x="16" y="32">${outW} × ${outH}</text></svg>`,
            { headers: { 'Content-Type': 'image/svg+xml' } }
          )
        })
      ]
    }
  },
  args: {
    iiif: '/level1-page/info.json',
    fitToRegions: true,
    size: '250,',
    scale: 1,
    regions: [{ coords: { x: 313, y: 211, w: 681, h: 1526 } }],
    authCondition: () => false
  },
  play: async ({ canvas, canvasElement }) => {
    await waitFor(() => expect(canvasElement.querySelector('img')?.naturalHeight).toBe(716))
    await expect(canvas.queryByText(/could not be loaded/)).not.toBeInTheDocument()
  }
}

// Story showing error state Not Found
export const ErrorStateNotFound: Story = {
  parameters: {
    msw: {
      handlers: [
        http.get('/non-existent-iiif-url.com/info.json', () => {
          return HttpResponse.json(
            {
              error: 'Not found'
            },
            { status: 404 }
          )
        })
      ]
    }
  },
  args: {
    iiif: '/non-existent-iiif-url.com/info.json',
    size: 'max',
    scale: 1,
    authCondition: defaultAuthCondition
  }
}

// Story showing error state Not Found
export const ErrorStateInfoAndImageForbidden: Story = {
  parameters: {
    msw: {
      handlers: [
        // Simulate a forbidden IIIF info request
        http.get('/forbidden/info.json', () => {
          return HttpResponse.json(
            {
              error: 'Forbidden'
            },
            { status: 403 }
          )
        }),
        // Simulate a forbidden image request
        http.get('/forbidden/full/max/0/default.jpg', () => {
          return HttpResponse.json(
            {
              error: 'Forbidden'
            },
            { status: 403 }
          )
        })
      ]
    }
  },
  args: {
    iiif: '/forbidden/info.json',
    size: 'max',
    scale: 1,
    authCondition: defaultAuthCondition
  }
}

// Story showing error state Not Found
export const ErrorStateGenericError: Story = {
  parameters: {
    msw: {
      handlers: [
        http.get('/generic-error/info.json', () => {
          return HttpResponse.json(
            {
              error: 'Generic Error'
            },
            { status: 500 }
          )
        })
      ]
    }
  },
  args: {
    iiif: '/generic-error/info.json',
    size: 'max',
    scale: 1,
    authCondition: defaultAuthCondition
  }
}

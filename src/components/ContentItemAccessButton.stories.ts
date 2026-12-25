import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { http, HttpResponse } from 'msw'
import { expect, waitFor, within } from 'storybook/test'
import ContentItemAccessButton from '@/components/ContentItemAccessButton.vue'
import {
  findSpecialMembershipAccessHandler,
  findSpecialMembershipAccessHandlerWithoutRequests
} from '.storybook/mswHandlers'

const meta: Meta<typeof ContentItemAccessButton> = {
  title: 'Components/ContentItemAccessButton',
  component: ContentItemAccessButton,
  tags: ['autodocs'],
  render: args => ({
    setup() {
      return { args }
    },
    components: { ContentItemAccessButton },
    template: `
      <div class="d-flex align-items-center p-4" style="height: 200px; width: 100%;">
        <ContentItemAccessButton  v-bind="args" />
      </div>
    `
  })
}

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: {
    specialMembershipAccessBitPositions: [2],
    access: 'partial'
  },
  parameters: {
    msw: {
      handlers: [findSpecialMembershipAccessHandler]
    }
  }
}

export const WithoutExistingRequest: Story = {
  args: {
    specialMembershipAccessBitPositions: [2],
    access: 'partial'
  },
  parameters: {
    msw: {
      handlers: [findSpecialMembershipAccessHandlerWithoutRequests]
    }
  }
}

export const NoAccess: Story = {
  args: { specialMembershipAccessBitPositions: [2], access: 'none' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button')).toHaveTextContent('No access - apply for access')
  }
}

export const FullAccess: Story = {
  args: { specialMembershipAccessBitPositions: [2], access: 'full' },
  parameters: { msw: { handlers: [findSpecialMembershipAccessHandler] } },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button')).toHaveTextContent(
      'Full access - view special membership'
    )
  }
}

/** No membership belongs to the item: a message says so. */
export const MembershipNotFound: Story = {
  args: { specialMembershipAccessBitPositions: [2], access: 'full' },
  parameters: {
    msw: {
      handlers: [
        http.get('/api/special-membership-plans', () =>
          HttpResponse.json({ data: [], pagination: { total: 0, limit: 10, offset: 0 } })
        )
      ]
    }
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button'))
    // the dialog is teleported to the body
    const message = await within(document.body).findByText(/could not find/)
    await waitFor(() => expect(message).toBeVisible())
  }
}

/** The membership cannot be loaded: a message says so. */
export const LoadingFailed: Story = {
  args: { specialMembershipAccessBitPositions: [2], access: 'full' },
  parameters: {
    msw: {
      handlers: [
        http.get('/api/special-membership-plans', () => new HttpResponse(null, { status: 500 }))
      ]
    }
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button'))
    const message = await within(document.body).findByText(/could not be loaded/)
    await waitFor(() => expect(message).toBeVisible())
  }
}

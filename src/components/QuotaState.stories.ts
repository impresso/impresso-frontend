import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { http, HttpResponse, delay } from 'msw'
import { expect } from 'storybook/test'
import QuotaState from './QuotaState.vue'

const meta = {
  component: QuotaState,
  tags: ['autodocs']
} satisfies Meta<typeof QuotaState>

export default meta
type Story = StoryObj<typeof meta>

const withResponse = (body: object, status = 200): Story['parameters'] => ({
  msw: { handlers: [http.get('/api/quota', () => HttpResponse.json(body, { status }))] }
})

export const Default: Story = {
  parameters: withResponse({
    enabled: true,
    quota: 100,
    used: 40,
    remaining: 60,
    percentageUsed: 40,
    windowDays: 30,
    secondsUntilReset: 864000
  })
}

export const NearLimit: Story = {
  parameters: withResponse({
    enabled: true,
    quota: 100,
    used: 95,
    remaining: 5,
    percentageUsed: 95,
    windowDays: 30,
    secondsUntilReset: 7200
  })
}

export const NotEnforced: Story = {
  parameters: withResponse({ enabled: false })
}

export const Loading: Story = {
  parameters: {
    msw: {
      handlers: [
        http.get('/api/quota', async () => {
          await delay('infinite')
          return HttpResponse.json({ enabled: false })
        })
      ]
    }
  }
}

export const ErrorState: Story = {
  name: 'Error',
  parameters: withResponse({ message: 'Something went wrong' }, 500)
}

export const Refresh: Story = {
  ...Default,
  play: async ({ canvas, userEvent }) => {
    const button = await canvas.findByRole('button', { name: 'Refresh' })
    await userEvent.click(button)
    await expect(button).toBeDisabled()
  }
}

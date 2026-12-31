import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { http, HttpResponse } from 'msw'
import { expect, screen, waitFor } from 'storybook/test'
import pinia from '@/plugins/pinia'
import { useSettingsStore } from '@/stores/settings'
import CopyToDatalabButton from './CopyToDatalabButton.vue'

const meta: Meta<typeof CopyToDatalabButton> = {
  title: 'Components/Datalab/CopyToDatalabButton',
  component: CopyToDatalabButton,
  tags: ['autodocs'],
  argTypes: {
    base64Filters: {
      control: 'text',
      description: 'Base64 encoded filters'
    },
    resource: {
      control: 'text',
      description: 'Resource type to fetch'
    },
    functionName: {
      control: 'text',
      description: 'The name of the function to generate code for'
    }
  },
  decorators: [
    () => ({
      template: '<div style="margin: 2rem; height:400px"><story/></div>'
    })
  ]
}

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: {
    base64Filters: 'eJyrVspJTU8tUtJRSswtyElVslLKS8xNVbJSKi5ILErOyCxWqgUA1IkO6A==',
    resource: 'search',
    functionName: 'search_articles'
  }
}

export const CustomButtonText: Story = {
  args: {
    base64Filters: 'eJyrVspJTU8tUtJRSswtyElVslLKS8xNVbJSKi5ILErOyCxWqgUAJZYL/g==',
    resource: 'search',
    functionName: 'search_articles'
  },
  render: args => ({
    components: { CopyToDatalabButton },
    setup() {
      return { args }
    },
    template: '<CopyToDatalabButton v-bind="args">Export to Notebook</CopyToDatalabButton>'
  })
}

const withCode = (code: string) => ({
  msw: {
    handlers: [
      http.get('/api/datalab-support/impresso-py-function', () => HttpResponse.json({ code }))
    ]
  }
})

const setExtendedCode = (show: boolean) => () => {
  const settings = useSettingsStore(pinia)
  const previous = settings.showExtendedDatalabCode
  settings.setShowExtendedDatalabCode(show)
  return () => settings.setShowExtendedDatalabCode(previous)
}

const searchCode = `impresso.search.find(
  term=AND(["suisse", "olympiade"]),
)`

/** The dialog with the code that connects to the API. */
export const ExtendedCode: Story = {
  args: Default.args,
  parameters: withCode(searchCode),
  beforeEach: setExtendedCode(true),
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: /try in datalab/i }))
    // the dialog is not always inside the canvas
    const code = (await screen.findByText(/Connect to the Impresso/)).closest('pre')
    await expect(code).toHaveTextContent('client = connect()')
    // the code of the search comes from the API
    await waitFor(() => expect(code).toHaveTextContent('client.search.find('))
  }
}

/** The dialog with only the code of the search. */
export const ShortCode: Story = {
  args: Default.args,
  parameters: withCode(searchCode),
  beforeEach: setExtendedCode(false),
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: /try in datalab/i }))
    const code = (await screen.findByText(/search\.find/)).closest('pre')
    await expect(code).toHaveTextContent('client.search.find(')
    await expect(code).not.toHaveTextContent('connect(')
  }
}

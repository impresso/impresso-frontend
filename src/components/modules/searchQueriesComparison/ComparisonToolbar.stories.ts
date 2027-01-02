import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { http, HttpResponse } from 'msw'
import { expect, fn, screen } from 'storybook/test'
import { installHelpRouter } from '.storybook/mockData/textAnalysisHelp'
import ComparisonToolbar from './ComparisonToolbar.vue'

const faq = ['how-inspect-compare', 'what-is-the-intersection-in-inspect-and-compare'].map(id => ({
  id,
  title: id,
  summary: 'Short answer',
  description: ['Full answer']
}))

const meta = {
  component: ComparisonToolbar,
  args: {
    scale: 'linear',
    sortingMethod: 'HighestAbsoluteIntersection',
    'onScale-change': fn(),
    'onSorting-method-change': fn()
  },
  parameters: {
    msw: {
      handlers: [
        http.get(import.meta.env.VITE_FAQ_JSON_URL, () =>
          HttpResponse.json({ en: { groups: [{ title: 'Inspect & Compare', faq }] } })
        )
      ]
    }
  },
  decorators: [
    story => ({
      components: { Story: story() },
      setup() {
        installHelpRouter()
      },
      template: '<Story />'
    })
  ]
} satisfies Meta<typeof ComparisonToolbar>

export default meta
type Story = StoryObj<typeof meta>

/** The facets can be ordered by the size of the intersection. */
export const Default: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Order by Number of shared items' }))
    await userEvent.click(await canvas.findByText('Sum of overlap percentages'))
    await expect(args['onSorting-method-change']).toHaveBeenCalledWith(
      'HighestTotalIntersectionInPercents'
    )
  }
}

/** The help opens with the mouse and links to the FAQ. The menu stays closed. */
export const ScaleHelp: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'About the scale' }))
    await expect(screen.getByRole('tooltip')).toHaveTextContent('Both show the same counts.')
    await expect(await screen.findByRole('link', { name: /more info/i })).toHaveAttribute(
      'href',
      '/faq#how-inspect-compare'
    )
    await expect(canvas.getByRole('button', { name: 'Scale: Linear' })).toHaveAttribute(
      'aria-expanded',
      'false'
    )
    await expect(args['onScale-change']).not.toHaveBeenCalled()
  }
}

/** The help opens and closes with the keyboard. The menu stays closed. */
export const OrderHelp: Story = {
  play: async ({ args, canvas, userEvent }) => {
    const help = canvas.getByRole('button', { name: 'About the order' })
    help.focus()
    await userEvent.keyboard('{Enter}')
    await expect(screen.getByRole('tooltip')).toHaveTextContent('It can exceed 100.')
    await expect(await screen.findByRole('link', { name: /more info/i })).toHaveAttribute(
      'href',
      '/faq#what-is-the-intersection-in-inspect-and-compare'
    )
    await expect(
      canvas.getByRole('button', { name: 'Order by Number of shared items' })
    ).toHaveAttribute('aria-expanded', 'false')
    await userEvent.keyboard('{Escape}')
    await expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
    await expect(help).toHaveFocus()
    await expect(args['onSorting-method-change']).not.toHaveBeenCalled()
  }
}

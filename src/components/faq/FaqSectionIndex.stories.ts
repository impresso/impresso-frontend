import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect, fn } from 'storybook/test'
import { buildFaqSections } from '@/logic/faqStructure'
import { faqContent } from '../../../.storybook/mockData/faq'
import FaqSectionIndex from './FaqSectionIndex.vue'

const sections = buildFaqSections(faqContent, 'More questions')

const meta = {
  component: FaqSectionIndex,
  args: {
    sections,
    activeId: 'section-text-reuse',
    onJump: fn(event => event.preventDefault())
  },
  decorators: [() => ({ template: '<div style="width: 13rem"><story /></div>' })]
} satisfies Meta<typeof FaqSectionIndex>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await expect(canvas.getByRole('link', { name: 'Text reuse' })).toHaveAttribute(
      'aria-current',
      'location'
    )
    await userEvent.click(canvas.getByRole('link', { name: 'Getting started' }))
    await expect(args.onJump).toHaveBeenCalledWith(expect.anything(), 'section-getting-started')
  }
}

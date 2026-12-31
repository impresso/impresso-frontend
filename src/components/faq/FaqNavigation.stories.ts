import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect, fn } from 'storybook/test'
import { buildFaqSections } from '@/logic/faqStructure'
import { buildFaqIndex, searchFaq } from '@/logic/faqSearch'
import { faqContent } from '../../../.storybook/mockData/faq'
import FaqNavigation from './FaqNavigation.vue'

const sections = buildFaqSections(faqContent, 'More questions')
const search = (query: string) => searchFaq(buildFaqIndex(sections), query)

const meta = {
  component: FaqNavigation,
  args: { sections, activeId: 'text-reuse', onJump: fn(event => event.preventDefault()) },
  decorators: [() => ({ template: '<div class="bg-light" style="width: 300px"><story /></div>' })]
} satisfies Meta<typeof FaqNavigation>

export default meta
type Story = StoryObj<typeof meta>

export const TableOfContents: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await expect(canvas.getByRole('link', { name: 'What is text reuse?' })).toHaveAttribute(
      'aria-current',
      'location'
    )
    await userEvent.click(canvas.getByRole('link', { name: 'Detecting text reuse' }))
    await expect(args.onJump).toHaveBeenCalledWith(expect.anything(), 'how-text-reuse-applied')
  }
}

export const Results: Story = {
  args: { results: search('Marie Curie') },
  play: async ({ canvas }) => {
    await expect(canvas.getAllByText('Marie')[0]).toBeVisible()
    await expect(canvas.queryByRole('link', { name: 'About the project' })).toBeNull()
  }
}

export const NoResults: Story = {
  args: { results: [] },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Try fewer or different words.')).toBeVisible()
  }
}

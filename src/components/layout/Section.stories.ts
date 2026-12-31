import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect } from 'storybook/test'
import Layout from './Layout.vue'
import Section from './Section.vue'

/**
 * A sidebar and a main section. Screens below 768 px show the sidebar above the main section
 * and hide its body behind a button with the `stackedLabel`. Wider screens keep the columns.
 * With `stackedScroll`, the header of a main section scrolls away on narrow screens.
 */
const meta = {
  component: Section,
  parameters: { layout: 'fullscreen' },
  args: { width: '380px', stackedLabel: 'Filters', stackedOpen: false },
  render: args => ({
    components: { Layout, Section },
    setup: () => ({ args }),
    template: `
      <div style="height: 100vh">
        <Layout>
          <Section v-bind="args">
            <template #header><div class="p-3">Search by keyword</div></template>
            <p v-for="year in 40" :key="year" class="px-3">Newspaper {{ year }}</p>
          </Section>
          <Section main>
            <template #header><h3 class="p-3 m-0">Results</h3></template>
            <p v-for="item in 40" :key="item" class="px-3">Article {{ item }}</p>
          </Section>
        </Layout>
      </div>`
  })
} satisfies Meta<typeof Section>

export default meta
type Story = StoryObj<typeof meta>

export const WideScreen: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole('button', { name: 'Filters' })).not.toBeInTheDocument()
    await expect(canvas.getByText('Newspaper 1')).toBeVisible()
    await expect(canvas.getByText('Article 1')).toBeVisible()
  }
}

export const NarrowScreen: Story = {
  globals: { viewport: { value: 'mobile1' } },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Filters' })).toHaveAttribute(
      'aria-expanded',
      'false'
    )
    await expect(canvas.getByText('Newspaper 1')).not.toBeVisible()
    await expect(canvas.getByText('Article 1')).toBeVisible()
  }
}

export const NarrowScreenOpen: Story = {
  globals: { viewport: { value: 'mobile1' } },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Filters' }))
    await expect(canvas.getByText('Newspaper 1')).toBeVisible()
    await expect(canvas.getByText('Results')).toBeVisible()
  }
}

export const NarrowScreenScrollingHeader: Story = {
  globals: { viewport: { value: 'mobile1' } },
  args: { main: true, stackedScroll: true, stackedLabel: undefined, width: 'auto' },
  render: args => ({
    components: { Layout, Section },
    setup: () => ({ args }),
    template: `
      <div style="height: 100vh">
        <Layout>
          <Section v-bind="args">
            <template #header><h3 class="p-3 m-0">Results</h3></template>
            <p v-for="item in 40" :key="item" class="px-3">Article {{ item }}</p>
          </Section>
        </Layout>
      </div>`
  }),
  play: async ({ canvas }) => {
    const heading = canvas.getByRole('heading', { name: 'Results' })
    const top = heading.getBoundingClientRect().top
    canvas.getByText('Article 40').scrollIntoView()
    await expect(heading.getBoundingClientRect().top).toBeLessThan(top - 100)
  }
}

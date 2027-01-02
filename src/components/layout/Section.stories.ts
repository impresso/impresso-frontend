import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect, waitFor } from 'storybook/test'
import { ref } from 'vue'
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

export const NarrowScreenManyFilters: Story = {
  name: 'Narrow Screen: many filters on a phone in landscape',
  render: args => ({
    components: { Layout, Section },
    setup: () => ({ args }),
    template: `
      <div style="width: 100%; height: 320px">
        <Layout>
          <Section v-bind="args">
            <template #header>
              <div class="p-3" style="height: 190px">Search by keyword, with several filters</div>
            </template>
            <p v-for="year in 40" :key="year" class="px-3">Newspaper {{ year }}</p>
          </Section>
          <Section main>
            <template #header><h3 class="p-3 m-0">Results</h3></template>
            <p v-for="item in 40" :key="item" class="px-3">Article {{ item }}</p>
          </Section>
        </Layout>
      </div>`
  }),
  globals: { viewport: { value: 'mobile1' } },
  play: async ({ canvas, userEvent }) => {
    const toggle = canvas.getByRole('button', { name: 'Filters' })
    await userEvent.click(toggle)
    const sidebar = toggle.parentElement!
    const isInView = (element: HTMLElement) => {
      const { top, bottom } = element.getBoundingClientRect()
      const bounds = sidebar.getBoundingClientRect()
      return top >= bounds.top - 1 && bottom <= bounds.bottom + 1
    }
    await waitFor(() => expect(isInView(canvas.getByText('Newspaper 1'))).toBe(true))
    await expect(isInView(toggle)).toBe(true)
    sidebar.scrollTop = 0
    await expect(isInView(toggle)).toBe(true)
  }
}

/** Like the FAQ page, the parent holds the open state with `v-model:stacked-open`. */
export const NarrowScreenOpenedByParent: Story = {
  ...NarrowScreenManyFilters,
  name: 'Narrow Screen: open state held by the parent',
  render: args => ({
    components: { Layout, Section },
    setup: () => ({ args, open: ref(false) }),
    template: `
      <div style="width: 100%; height: 320px">
        <Layout>
          <Section v-bind="args" v-model:stacked-open="open">
            <template #header>
              <div class="p-3" style="height: 190px">Search by keyword, with several filters</div>
            </template>
            <p v-for="year in 40" :key="year" class="px-3">Newspaper {{ year }}</p>
          </Section>
          <Section main>
            <template #header><h3 class="p-3 m-0">Results</h3></template>
            <p v-for="item in 40" :key="item" class="px-3">Article {{ item }}</p>
          </Section>
        </Layout>
      </div>`
  })
}

export const NarrowScreenCollapsedBefore: Story = {
  name: 'Narrow Screen: collapsed on a wider screen before',
  globals: { viewport: { value: 'mobile1' } },
  args: { collapsible: true, defaultCollapsed: true },
  play: async ({ canvas, userEvent }) => {
    const toggle = canvas.getByRole('button', { name: 'Filters' })
    await waitFor(() => expect(toggle.getBoundingClientRect().width).toBeGreaterThan(300))
    await expect(canvas.queryByRole('button', { name: 'Expand section' })).not.toBeInTheDocument()
    await userEvent.click(toggle)
    await expect(canvas.getByText('Newspaper 1')).toBeVisible()
  }
}

export const NarrowScreenSidebarBelow: Story = {
  name: 'Narrow Screen: a closed sidebar below the main section',
  globals: { viewport: { value: 'mobile1' } },
  args: { stackedLabel: 'Pages' },
  render: args => ({
    components: { Layout, Section },
    setup: () => ({ args }),
    template: `
      <div style="height: 100vh">
        <Layout>
          <Section main>
            <template #header><h3 class="p-3 m-0">Issue</h3></template>
            <p v-for="item in 40" :key="item" class="px-3">Article {{ item }}</p>
          </Section>
          <Section v-bind="args" class="border-left">
            <p v-for="page in 8" :key="page" class="px-3">Page {{ page }}</p>
          </Section>
        </Layout>
      </div>`
  }),
  play: async ({ canvas }) => {
    const sidebar = canvas.getByRole('button', { name: 'Pages' }).parentElement!
    await expect(sidebar.offsetHeight).toBeLessThan(60)
  }
}

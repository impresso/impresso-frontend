import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { http, HttpResponse } from 'msw'
import { expect, fn } from 'storybook/test'
import type { FilterWithItems } from '@/models'
import SearchPills from './SearchPills.vue'
import type { PillItem, SearchPillsProps } from './SearchPills.vue'

interface StoryProps extends SearchPillsProps {
  filters?: FilterWithItems<PillItem>[]
  onChanged?: (filters: FilterWithItems<PillItem>[]) => void
}

const meta: Meta<typeof SearchPills> = {
  title: 'Components/SearchPills',
  component: SearchPills,
  tags: ['autodocs'],
  argTypes: {},
  args: {},
  render: args => {
    ;(window as any).impressoDocumentsYearSpan = { firstYear: 1738, lastYear: 2018 }
    return {
      components: { SearchPills },
      setup() {
        return { args }
      },
      template:
        '<div style="height: 400px; width: 100%; text-align:end"><SearchPills v-bind="args"/></div>'
    }
  },
  decorators: []
} satisfies Meta<typeof SearchPills>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: {
    filters: [
      {
        type: 'string',
        q: ['lune', 'soleil']
      },
      {
        type: 'language',
        q: ['fr', 'it', 'en', 'fi']
      }
    ]
  } as StoryProps
}

/** Providers have a full name, also those the interface has no translation for. */
export const ProviderFilter: Story = {
  args: {
    filters: [
      {
        type: 'partner',
        q: ['BNL', 'BCUL'],
        items: [
          { id: 'BNL', title: 'National Library of Luxembourg (BNL)' },
          { id: 'BCUL', title: 'Cantonal and University Library of Lausanne (BCUL)' }
        ]
      }
    ]
  } as StoryProps,
  play: async ({ canvas }) => {
    const [pill] = canvas.getAllByText(/National Library of Luxembourg \(BNL\)/)
    await expect(pill).toBeVisible()
    await expect(pill).toHaveTextContent('Cantonal and University Library of Lausanne (BCUL)')
  }
}

export const KeywordFilters: Story = {
  args: {
    filters: [
      { type: 'string', op: 'OR', q: ['vente', 'vins'] },
      { type: 'string', op: 'AND', q: ['prix', 'consommateur'] },
      { type: 'string', q: ['vente or vins'] },
      { type: 'string', q: 'Bern, Schweiz' },
      { type: 'string', context: 'exclude', q: ['annonce'] }
    ]
  } as StoryProps
}

export const PageFilter: Story = {
  args: {
    filters: [
      {
        context: 'include',
        op: 'OR',
        type: 'page',
        q: ['1', '3']
      }
    ]
  } as StoryProps
}

export const IssueFilter: Story = {
  args: {
    filters: [{ type: 'issue', q: ['AS-2015-01-01-a'], items: [{ id: 'AS-2015-01-01-a' }] }]
  } as StoryProps,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(await canvas.findByRole('button', { name: /AS-2015-01-01-a/ }))
    await expect(await canvas.findByText('Issue')).toBeVisible()
  }
}

export const ManyPagesFilter: Story = {
  args: {
    filters: [
      {
        context: 'include',
        op: 'OR',
        type: 'page',
        q: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'],
        items: [
          { id: '1', label: '1', name: '1' },
          { id: '2', label: '2', name: '2' },
          { id: '3', label: '3', name: '3' },
          { id: '4', label: '4', name: '4' },
          { id: '5', label: '5', name: '5' },
          { id: '6', label: '6', name: '6' },
          { id: '7', label: '7', name: '7' },
          { id: '8', label: '8', name: '8' },
          { id: '9', label: '9', name: '9' },
          { id: '10', label: '10', name: '10' },
          { id: '11', label: '11', name: '11' },
          { id: '12', label: '12', name: '12' }
        ]
      }
    ]
  } as StoryProps
}

/** Semantic searches: from a content item, from a text, and an older link without a label. */
export const SemanticSimilarityFilters: Story = {
  args: {
    filters: [
      {
        type: 'embedding',
        label: 'content-item/JDG-1947-11-25-a-i0001',
        q: ['gte-768:DHiRveAPTD1nsQW75pszPR2Mc70k3eq9']
      },
      {
        type: 'embedding',
        label: 'strikes of railway workers',
        q: ['gte-768:RsewvaylsD0Jj3k8TT42PWdVfbyn7tu9']
      },
      { type: 'embedding', q: ['gte-768:RsewvaylsD0Jj3k8TT42PWdVfbyn7tu9'] }
    ]
  } as StoryProps,
  parameters: {
    msw: {
      handlers: {
        contentItem: http.get('/api/content-items/:id', ({ params }) =>
          HttpResponse.json({
            id: params.id,
            meta: { sourceType: 'newspaper', date: '1947-11-25T00:00:00Z', mediaId: 'JDG' },
            text: { title: 'Le rôle de M. Schuman', itemType: 'ar' }
          })
        )
      }
    }
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('button', { name: 'JDG-1947-11-25-a-i0001', expanded: false })
    ).toBeVisible()
    await expect(canvas.getByRole('button', { name: '“strikes of railway workers”' })).toBeVisible()
    await expect(canvas.getByRole('button', { name: 'Unnamed vector' })).toBeVisible()
  }
}

export const MonthFilter: Story = {
  args: {
    filters: [{ context: 'include', op: 'OR', type: 'month', q: ['12', '3'] }],
    onChanged: fn()
  } as StoryProps,
  play: async ({ canvas, userEvent, args }) => {
    const pill = canvas.getByRole('button', { name: /March\s*or\s*December/i })
    await userEvent.click(pill)
    await expect(canvas.getByRole('checkbox', { name: 'March' })).toBeChecked()
    await expect(canvas.getByRole('checkbox', { name: 'April' })).not.toBeChecked()
    await userEvent.click(canvas.getByRole('checkbox', { name: 'December' }))
    await userEvent.click(canvas.getByRole('checkbox', { name: 'April' }))
    await userEvent.click(canvas.getByRole('button', { name: /apply/i }))
    await expect((args as StoryProps).onChanged).toHaveBeenCalledWith([
      expect.objectContaining({ type: 'month', q: ['3', '4'] })
    ])
  }
}

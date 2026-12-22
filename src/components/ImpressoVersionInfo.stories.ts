import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect } from 'storybook/test'
import ImpressoVersionInfo from '@/components/ImpressoVersionInfo.vue'

const repo = (version: string, name: string) => ({
  version,
  revision: 'abc1234',
  branch: 'main',
  gitRepoUrl: `https://github.com/impresso/${name}`,
  gitCommitUrl: `https://github.com/impresso/${name}/commit/abc1234`,
  gitCommitUrlLabel: `impresso/${name}`
})

const meta = {
  title: 'Components/ImpressoVersionInfo',
  component: ImpressoVersionInfo,
  tags: ['autodocs'],
  args: {
    frontend: repo('v1.2.3', 'impresso-frontend'),
    middleLayer: repo('v4.5.6', 'impresso-middle-layer')
  }
} satisfies Meta<typeof ImpressoVersionInfo>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('link', { name: 'v1.2.3' })).toHaveAttribute(
      'href',
      'https://github.com/impresso/impresso-frontend/commit/abc1234'
    )
    await expect(canvas.getByRole('link', { name: 'v4.5.6' })).toBeVisible()
  }
}

export const Verbose: Story = {
  args: { verbose: true },
  play: async ({ canvas }) => {
    await expect(canvas.getAllByText('abc1234')).toHaveLength(2)
  }
}

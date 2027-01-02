import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import ImpressoVersionInfo from './ImpressoVersionInfo.vue'
import type { GitRepoInfo } from '@/models/ImpressoMetadata'

const repo = (version: string, name: string): GitRepoInfo => ({
  version,
  revision: 'abc1234',
  branch: 'main',
  gitRepoUrl: `https://github.com/impresso/${name}`,
  gitCommitUrl: `https://github.com/impresso/${name}/commit/abc1234`,
  gitCommitUrlLabel: `impresso/${name}`
})

describe('ImpressoVersionInfo', () => {
  const mountComponent = () =>
    mount(ImpressoVersionInfo, {
      props: {
        frontend: repo('v1.2.3', 'impresso-frontend'),
        middleLayer: repo('v4.5.6', 'impresso-middle-layer')
      },
      global: { mocks: {
          $t: (key: string, params?: Record<string, string>) =>
            params ? `${key}(${Object.values(params).join(',')})` : key
        } }
    })

  it('links the frontend version to its commit', () => {
    const link = mountComponent().find('[data-testid="frontend-version"] a')
    expect(link.text()).toBe('v1.2.3')
    expect(link.attributes('href')).toBe('https://github.com/impresso/impresso-frontend/commit/abc1234')
  })

  it('links the middle layer version to its commit', () => {
    const link = mountComponent().find('[data-testid="middle-layer-version"] a')
    expect(link.text()).toBe('v4.5.6')
    expect(link.attributes('href')).toBe(
      'https://github.com/impresso/impresso-middle-layer/commit/abc1234'
    )
  })

  it('uses translated labels', () => {
    const text = mountComponent().text()
    expect(text).toContain('webApp')
    expect(text).toContain('middleLayer')
  })

  it('shows the commit sha only when verbose', async () => {
    const wrapper = mountComponent()
    expect(wrapper.text()).not.toContain('abc1234')
    await wrapper.setProps({ verbose: true })
    expect(wrapper.text()).toContain('revision(abc1234)')
  })
})

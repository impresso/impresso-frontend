import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import SourceOverviewLegend from './SourceOverviewLegend.vue'

const legendText = (props: { normalizeLocally?: boolean; withPowerScale?: boolean }) =>
  mount(SourceOverviewLegend, {
    props,
    global: {
      mocks: { $t: (key: string) => key },
      stubs: { InfoButton: { template: '<div><slot name="details" /></div>' } }
    }
  }).text()

describe('SourceOverviewLegend', () => {
  it('compares heights with all sources by default', () => {
    const text = legendText({})
    expect(text).toContain('heightAllSources')
    expect(text).not.toContain('heightPowerScale')
  })

  it('follows the visualisation settings', () => {
    const text = legendText({ normalizeLocally: true, withPowerScale: true })
    expect(text).toContain('heightPerSource')
    expect(text).not.toContain('heightAllSources')
    expect(text).toContain('heightPowerScale')
  })

  it('says that colours always compare all sources', () => {
    expect(legendText({ normalizeLocally: true })).toContain('colorAllSources')
  })
})

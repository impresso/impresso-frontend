import { flushPromises, mount, shallowMount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import InfoModal from '@/components/InfoModal.vue'
import { specialMembershipAccess } from '@/services'
import { bigIntToBase64Bytes } from '@/util/bigint'
import ContentItemAccess from './ContentItemAccess.vue'
import ContentItemAccessButton from './ContentItemAccessButton.vue'
import SpecialMembershipRequestModal from './specialMembership/SpecialMembershipRequestModal.vue'

const PlanBit = 1n << 3n
const MembershipBit = 1n << 20n
const state = vi.hoisted(() => ({ bitmap: '' }))

vi.mock('@/services', () => ({ specialMembershipAccess: { find: vi.fn() } }))
vi.mock('@/stores/user', () => ({
  useUserStore: () => ({ userData: { id: 1 }, bitmap: state.bitmap })
}))
vi.mock('@/stores/features', () => ({
  useFeaturesStore: () => ({
    features: { specialMemberships: { enabled: true } },
    isSpecialMembershipsEnabled: true,
    isSpecialMembershipRequestsEnabled: true
  })
}))

const global = { mocks: { $t: (key: string) => key }, stubs: { teleport: true } }

describe('ContentItemAccess', () => {
  type Dimension = 'explore' | 'transcript' | 'facsimile'
  const all: Dimension[] = ['explore', 'transcript', 'facsimile']

  const accessText = (granted: Dimension[], accessDimensions?: Dimension[]) => {
    state.bitmap = bigIntToBase64Bytes(PlanBit)
    const bitmap = (dimension: Dimension) =>
      bigIntToBase64Bytes(granted.includes(dimension) ? MembershipBit | PlanBit : MembershipBit)
    const item = {
      access: {
        accessBitmaps: {
          explore: bitmap('explore'),
          getTranscript: bitmap('transcript'),
          getImages: bitmap('facsimile')
        }
      }
    }
    return shallowMount(ContentItemAccess, { props: { item, accessDimensions }, global })
      .findComponent(ContentItemAccessButton)
      .props('access')
  }

  it.each<[Dimension[], string]>([
    [[], 'none'],
    [['explore'], 'partial'],
    [['explore', 'transcript'], 'full'],
    [['explore', 'facsimile'], 'partial'],
    [all, 'full']
  ])('follows the Web App and transcript icons for %j', (granted, expected) => {
    expect(accessText(granted)).toBe(expected)
  })

  it('includes the facsimile where its icon is shown', () => {
    expect(accessText(['explore', 'transcript'], all)).toBe('partial')
    expect(accessText(all, all)).toBe('full')
  })
})

describe('ContentItemAccessButton', () => {
  const click = async () => {
    const wrapper = mount(ContentItemAccessButton, {
      props: { specialMembershipAccessBitPositions: [20], access: 'full' },
      global: {
        ...global,
        stubs: { teleport: true, InfoModal: true, SpecialMembershipRequestModal: true }
      }
    })
    await wrapper.find('button').trigger('click')
    await flushPromises()
    return {
      messages: wrapper.findAllComponents(InfoModal).filter(modal => modal.props('isVisible')),
      request: wrapper.findComponent(SpecialMembershipRequestModal).props('isVisible')
    }
  }

  beforeEach(() => {
    vi.spyOn(console, 'info').mockImplementation(() => {})
    vi.spyOn(console, 'log').mockImplementation(() => {})
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  it('opens the special membership', async () => {
    vi.mocked(specialMembershipAccess.find).mockResolvedValue({ data: [{ id: 1 }] } as never)
    const { messages, request } = await click()
    expect(messages).toHaveLength(0)
    expect(request).toBe(true)
  })

  it('shows a message when no membership is found', async () => {
    vi.mocked(specialMembershipAccess.find).mockResolvedValue({ data: [] } as never)
    const { messages, request } = await click()
    expect(messages).toHaveLength(1)
    expect(request).toBe(false)
  })

  it('shows a message when the membership cannot be loaded', async () => {
    vi.mocked(specialMembershipAccess.find).mockRejectedValue(new Error('failed'))
    const { messages, request } = await click()
    expect(messages).toHaveLength(1)
    expect(request).toBe(false)
  })
})

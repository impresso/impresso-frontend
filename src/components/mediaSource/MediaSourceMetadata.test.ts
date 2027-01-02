import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import MediaSourceMetadata from './MediaSourceMetadata.vue'
import type { MediaSourceMetadataProps } from './MediaSourceMetadata.vue'

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('MediaSourceMetadata CSV export', () => {
  it('exports original text while rendering links and escaping HTML', async () => {
    const createObjectURL = vi.fn<(blob: Blob) => string>(() => 'blob:metadata')
    vi.stubGlobal('URL', class extends URL {
      static createObjectURL = createObjectURL
    })
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})

    const value = 'A & B <script>alert(1)</script>, "quoted" https://example.com/?a=1&b=2'
    const item = {
      id: 'source-1',
      properties: [{ id: 'description', value }]
    } as MediaSourceMetadataProps['item']
    const wrapper = mount(MediaSourceMetadata, {
      props: { item },
      global: { mocks: { $t: (key: string) => key } }
    })

    expect(wrapper.find('script').exists()).toBe(false)
    expect(wrapper.get('a').attributes('href')).toBe('https://example.com/?a=1&b=2')
    expect(wrapper.text()).toContain(value)

    await wrapper.get('button').trigger('click')
    const blob = createObjectURL.mock.calls[0][0] as Blob
    const csv = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(reader.result as string)
      reader.onerror = () => reject(reader.error)
      reader.readAsText(blob)
    })
    expect(csv).toBe(
      'Category,Property,Value\nidentity,description,"A & B <script>alert(1)</script>, ""quoted"" https://example.com/?a=1&b=2"'
    )
  })
})

describe('MediaSourceMetadata article segmentation', () => {
  it('replaces the technical label on the page, but not in the CSV file', async () => {
    const createObjectURL = vi.fn<(blob: Blob) => string>(() => 'blob:metadata')
    vi.stubGlobal('URL', class extends URL {
      static createObjectURL = createObjectURL
    })
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    const item = {
      id: 'NZZ',
      type: 'newspaper',
      properties: [{ id: 'olr', label: 'olr', value: 'n' }]
    } as MediaSourceMetadataProps['item']
    const wrapper = mount(MediaSourceMetadata, {
      props: { item },
      global: { mocks: { $t: (key: string) => key }, stubs: { InfoButton: true } }
    })

    expect(wrapper.text()).toContain('articleSegmentation.notAvailable')
    expect(wrapper.text()).not.toContain('property.olr')

    await wrapper.get('button').trigger('click')
    const reader = new FileReader()
    const loaded = new Promise(resolve => (reader.onload = resolve))
    reader.readAsText(createObjectURL.mock.calls[0][0])
    await loaded
    expect(reader.result).toBe('Category,Property,Value\nspecs,olr,n')
  })
})

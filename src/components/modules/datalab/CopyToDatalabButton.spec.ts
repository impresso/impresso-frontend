import { flushPromises, shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { datalabSupport } from '@/services'
import { useSettingsStore } from '@/stores/settings'
import CopyToDatalabButton from './CopyToDatalabButton.vue'
import CopyToDatalabPanel from './CopyToDatalabPanel.vue'

vi.mock('@/services', () => ({ datalabSupport: { get: vi.fn() } }))

const getCode = async (code: string, extended: boolean, publicApiUrl?: string) => {
  vi.mocked(datalabSupport.get).mockResolvedValue({ code } as never)
  useSettingsStore().setShowExtendedDatalabCode(extended)
  const wrapper = shallowMount(CopyToDatalabButton, {
    props: { base64Filters: '', resource: 'search', functionName: 'find', publicApiUrl },
    global: {
      stubs: { Modal: { template: '<div><slot /></div>' } },
      mocks: { $t: (key: string) => key }
    }
  })
  await flushPromises()
  return wrapper.findComponent(CopyToDatalabPanel).props('code')
}

describe('CopyToDatalabButton code', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('names the connection "client" and uses it for the search', async () => {
    expect(await getCode('impresso.search.find(\n\tterm=AND(["a","b"])\n)', true)).toBe(
      `from impresso import connect

# Connect to the Impresso Public API
client = connect()

from impresso import AND

client.search.find(
\tterm=AND(["a","b"])
)`
    )
  })

  it('uses "client" in the short code too', async () => {
    expect(await getCode('impresso.search.find(term="a")', false)).toBe(
      'client.search.find(term="a")'
    )
  })

  it('passes the public API URL to connect()', async () => {
    expect(await getCode('impresso.search.find()', true, 'https://example.org/v1')).toContain(
      'client = connect("https://example.org/v1")'
    )
  })
})

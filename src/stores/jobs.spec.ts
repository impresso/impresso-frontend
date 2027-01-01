import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import CreateCollectionModal from '@/components/CreateCollectionModal.vue'
import { collections, collectionsItems, jobs as jobsService } from '@/services'
import { useJobsStore } from './jobs'
import { useNotificationsStore } from './notifications'

vi.mock('@/services', () => ({
  jobs: { find: vi.fn() },
  collections: { create: vi.fn() },
  collectionsItems: { create: vi.fn() },
  errorCollector: { create: vi.fn() }
}))

const collection = { id: 'local-new', name: 'Cholera' }
const running = {
  id: 7,
  type: 'BCQ',
  status: 'RUN',
  extra: { collection, total: 1300 }
}
const done = { ...running, status: 'DON', extra: { ...running.extra, added: 1247 } }
const reason =
  'No items were added. This operation would exceed the limit of 50,000 distinct items.'
const rejected = { ...running, status: 'ERR', extra: { ...running.extra, message: reason } }

const serverHas = (...items: unknown[]) =>
  vi.mocked(jobsService.find).mockResolvedValue({ data: items, total: items.length } as any)
const messages = () => useNotificationsStore().notifications.map(({ message }) => message)

describe('additions to a collection', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('announces the start and, once, the number of new items', async () => {
    const store = useJobsStore()
    serverHas(running)
    await store.trackAddition(running)
    expect(messages()).toEqual(['Adding items to your collection…'])

    store.updateJob(done as any)
    serverHas(done)
    await store.loadJobs()
    expect(messages()).toEqual([
      'Adding items to your collection…',
      '1,247 items added to your collection. 53 items were already in it.'
    ])
  })

  it('finds the outcome by polling when no event arrives', async () => {
    const store = useJobsStore()
    serverHas(running)
    await store.trackAddition(running)
    serverHas(rejected)
    await store.loadJobs()
    expect(messages().at(-1)).toBe(reason)
    expect(useNotificationsStore().notifications.at(-1)).toMatchObject({
      title: 'Cholera',
      type: 'error'
    })
    // stays longer than other messages
    vi.advanceTimersByTime(15000)
    expect(messages()).toEqual([reason])
  })

  it('reports an outcome that arrives before the list of tasks', async () => {
    const store = useJobsStore()
    serverHas()
    await store.trackAddition(running)
    store.updateJob(rejected as any)
    await flushPromises()
    expect(messages().at(-1)).toBe(reason)
  })

  it('reports a job that ended before the first look at the list', async () => {
    serverHas(done)
    await useJobsStore().trackAddition(running)
    expect(messages()).toHaveLength(2)
  })

  it('stays silent about older tasks, exports and servers that send no job', async () => {
    const store = useJobsStore()
    serverHas(done, { id: 8, type: 'EXP', status: 'DON' })
    await store.loadJobs()
    await store.trackAddition(undefined)
    await store.trackAddition('')
    expect(messages()).toEqual([])
  })

  it('follows the addition to a collection created on the Search page', async () => {
    vi.mocked(collections.create).mockResolvedValue(collection as any)
    vi.mocked(collectionsItems.create).mockResolvedValue({ job: running } as any)
    serverHas(running)
    const wrapper = mount(CreateCollectionModal, {
      props: { show: true, filters: [{ type: 'string', q: 'cholera' }] },
      global: {
        stubs: {
          Modal: { template: '<div><slot /></div>' },
          CreateCollectionForm: {
            template: "<button @click=\"$emit('submit', { name: 'Cholera' })\" />"
          }
        }
      }
    })
    await wrapper.get('button').trigger('click')
    await flushPromises()
    expect(wrapper.emitted('success')).toHaveLength(1)
    expect(messages()).toEqual(['Adding items to your collection…'])
  })
})

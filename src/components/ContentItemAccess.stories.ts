import { accessHelp } from '.storybook/mockData/accessHelp'
import { installHelpRouter } from '.storybook/mockData/textAnalysisHelp'
import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { onUnmounted } from 'vue'
import ContentItemAccess from '@/components/ContentItemAccess.vue'
import type { ContentItemAccessProps } from '@/components/ContentItemAccess.vue'
import { findSpecialMembershipAccessHandler } from '.storybook/mswHandlers'
import { useFeaturesStore } from '@/stores/features'
import { useUserStore } from '@/stores/user'
import { bigIntToBase64Bytes } from '@/util/bigint'

const meta: Meta<typeof ContentItemAccess> = {
  title: 'Components/ContentItemAccess',
  component: ContentItemAccess,
  tags: ['autodocs'],
  parameters: { msw: { handlers: [accessHelp] } },
  render: args => {
    return {
      setup() {
        installHelpRouter()
        const userStore = useUserStore()
        userStore
          .refreshUser()
          .catch(() => {})
          .finally(() => {
            userStore.setAcceptTermsDate(new Date().toISOString())
          })
        userStore.setBitmap(bigIntToBase64Bytes(BigInt('0b1111111111'))) // full access
        return { args }
      },
      components: { ContentItemAccess },
      template: `
        <div class="bg-light d-flex align-items-center p-4" style="height: 200px;width: 100%;">
          <ContentItemAccess v-bind="args">
          </ContentItemAccess>
        </div>
      `
    }
  }
}

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: {
    accessDimensions: ['explore', 'transcript', 'facsimile'],
    item: {
      id: 'article',
      type: 'ar',
      dataProvider: 'Impresso',
      publicationDate: '2024-01-01',
      title: 'Sample Article',
      nbPages: 10,
      pages: [],
      transcriptLength: 0,
      access: {
        dataDomain: 'prt',
        copyright: 'in_cpy',
        accessBitmaps: {
          explore: 'AAAAAAAAAAI=',
          getTranscript: 'AAAAgAAAAAA=',
          getImages: 'AAAAgAAAAAA='
        }
      }
    }
  } as ContentItemAccessProps
}

export const ExploreAndTranscript: Story = {
  args: {
    item: {
      id: 'article',
      type: 'ar',
      dataProvider: 'Impresso',
      publicationDate: '2024-01-01',
      title: 'Sample Article',
      nbPages: 10,
      pages: [],
      transcriptLength: 0,
      access: {
        dataDomain: 'prt',
        copyright: 'in_cpy',
        accessBitmaps: {
          explore: 'AAAAAAAAAAI=',
          getTranscript: 'AAAAAAAAAAI=',
          getImages: 'AAAAgAAAAAA='
        }
      }
    }
  } as ContentItemAccessProps
}

export const ExploreAndFacsimile: Story = {
  args: {
    item: {
      id: 'article',
      type: 'ar',
      dataProvider: 'Impresso',
      publicationDate: '2024-01-01',
      title: 'Sample Article',
      nbPages: 10,
      pages: [],
      transcriptLength: 0,
      access: {
        dataDomain: 'prt',
        copyright: 'in_cpy',
        accessBitmaps: {
          explore: 'AAAAAAAAAAI=',
          getTranscript: 'AAAAgAAAAAA=',
          getImages: 'AAAAAAAAAAI='
        }
      }
    }
  } as ContentItemAccessProps
}
export const fullAccess: Story = {
  args: {
    item: {
      id: 'open-article',
      type: 'ar',
      dataProvider: 'Impresso',
      publicationDate: '2024-01-01',
      title: 'Open Access Article',
      nbPages: 10,
      pages: [],
      transcriptLength: 0,
      access: {
        dataDomain: 'prt',
        copyright: 'in_cpy',
        accessBitmaps: {
          explore: 'AAAAAAAAAAE=',
          getTranscript: 'AAAAAAAAAAE=',
          getImages: 'AAAAAAAAAAE='
        }
      }
    }
  } as ContentItemAccessProps
}

export const noAccess: Story = {
  args: {
    item: {
      id: 'very-closed-article',
      type: 'ar',
      dataProvider: 'Impresso',
      publicationDate: '2024-01-01',
      title: 'Very Closed Article',
      nbPages: 10,
      pages: [],
      transcriptLength: 0,
      access: {
        dataDomain: 'prt',
        copyright: 'in_cpy',
        accessBitmaps: {
          explore: 'AAAAAAAAQAA=',
          getTranscript: 'AAAAAAAAQAA=',
          getImages: 'AAAAAAAAQAA='
        }
      }
    }
  } as ContentItemAccessProps
}

const planBit = 1n << 3n
const membershipBit = 1n << 20n
const bitmap = (granted: boolean) =>
  bigIntToBase64Bytes(granted ? membershipBit | planBit : membershipBit)

/** Items covered by a special membership: the text next to the icons agrees with them. */
export const SpecialMembership: Story = {
  parameters: { msw: { handlers: [accessHelp, findSpecialMembershipAccessHandler] } },
  render: () => ({
    components: { ContentItemAccess },
    setup() {
      installHelpRouter()
      const userStore = useUserStore()
      const featuresStore = useFeaturesStore()
      const { userData, bitmap: userBitmap } = userStore
      const features = featuresStore.features
      userStore.setUserData({ id: 1, username: 'reader' } as never)
      userStore.setBitmap(bigIntToBase64Bytes(planBit))
      featuresStore.setFeatureEnabled('specialMemberships', true)
      // the stores are shared with the other stories
      onUnmounted(() => {
        userStore.setUserData(userData)
        userStore.setBitmap(userBitmap)
        featuresStore.setFeatures(features)
      })
      const items = [0, 1, 2, 3].map(count => ({
        access: {
          accessBitmaps: {
            explore: bitmap(count > 0),
            getTranscript: bitmap(count > 1),
            getImages: bitmap(count > 2)
          }
        }
      }))
      return { items }
    },
    template: `
      <div class="bg-light d-flex flex-column gap-3 p-4">
        <ContentItemAccess v-for="(item, index) in items" :key="index" :item="item" />
      </div>
    `
  })
}

<template>
  <Modal
    :show="isVisible"
    :title="$t('comparePassagesInCluster')"
    modalClass="CompareTextReusePassageModal"
    dialogClass="modal-dialog-scrollable modal-xl"
    :hideFooter="true"
    @close="dismiss"
  >
    <div class="CompareTextReusePassageModal_body d-flex flex-column">
      <TextReusePassageMonitor v-if="item" :item="item" class="flex-grow-1 bg-dark">
        <template #cluster>
          <div class="d-flex flex-column align-items-start gap-2">
            <div class="d-flex align-items-center gap-2 flex-wrap">
              <span class="small">{{ $t('clusterId') }}</span>
              <ContentItemIdLabel class="bg-light text-break" :id="item.textReuseCluster.id" />
            </div>
            <ClusterPassagesLink
              class="text-white"
              :cluster-id="item.textReuseCluster.id"
              :count="item.textReuseCluster.clusterSize"
              @click="dismiss"
            />
          </div>
        </template>
      </TextReusePassageMonitor>
    </div>
  </Modal>
</template>

<script setup lang="ts">
import ContentItemIdLabel from './ContentItemIdLabel.vue'
import ClusterPassagesLink from './modules/textReuse/ClusterPassagesLink.vue'
import Modal from 'impresso-ui-components/components/legacy/BModal.vue'
import TextReusePassageMonitor from '@/components/TextReusePassageMonitor.vue'
import type { Props as TextReusePassageMonitorProps } from '@/components/TextReusePassageMonitor.vue'

export interface CompareTextReusePassageModalProps {
  isVisible?: boolean
  item?: TextReusePassageMonitorProps['item'] | null
}

withDefaults(defineProps<CompareTextReusePassageModalProps>(), {
  isVisible: false,
  item: null
})

const emit = defineEmits<{
  (e: 'dismiss'): void
}>()

const dismiss = () => {
  emit('dismiss')
}
</script>

<style lang="css">
.CompareTextReusePassageModal .modal-body {
  padding: 0;
}

.CompareTextReusePassageModal_body {
  min-height: 70vh;
}
</style>

<i18n lang="json">
{
  "en": {
    "clusterId": "Cluster ID",
    "comparePassagesInCluster": "Compare passages in cluster"
  }
}
</i18n>

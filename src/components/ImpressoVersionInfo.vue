<template>
  <div class="ImpressoVersionInfo">
    <div data-testid="frontend-version">
      {{ $t('webApp') }}
      <a :href="frontend.gitCommitUrl" target="_blank">
        {{ frontend.version || 'unknown' }}
        <template v-if="verbose">
          -
          {{ $t('revision', { sha: frontend.revision || 'unknown' }) }}
        </template>
      </a>
    </div>
    <div data-testid="middle-layer-version">
      {{ $t('middleLayer') }}
      <a :href="middleLayer.gitCommitUrl" target="_blank">
        {{ middleLayer.version || 'unknown' }}
        <template v-if="verbose">
          -
          {{ $t('revision', { sha: middleLayer.revision || 'unknown' }) }}
        </template>
      </a>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { GitRepoInfo } from '@/models/ImpressoMetadata'

export interface ImpressoVersionInfoProps {
  frontend: GitRepoInfo
  middleLayer: GitRepoInfo
  /** Also show the commit sha */
  verbose?: boolean
}

defineProps<ImpressoVersionInfoProps>()
</script>

<i18n lang="json">
{
  "en": {
    "webApp": "Web App release:",
    "middleLayer": "API release:",
    "revision": "(revision: {sha})"
  }
}
</i18n>

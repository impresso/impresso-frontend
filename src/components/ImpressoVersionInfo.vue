<template>
  <div class="ImpressoVersionInfo">
    <div data-testid="frontend-version">
      {{ $t('webApp') }}: {{ $t('release') }}
      <a :href="frontend.gitCommitUrl" target="_blank">{{ frontend.version }}</a>
    </div>
    <div data-testid="middle-layer-version">
      {{ $t('middleLayer') }}: {{ $t('release') }}
      <a :href="middleLayer.gitCommitUrl" target="_blank">{{ middleLayer.version }}</a>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { GitRepoInfo } from '@/models/ImpressoMetadata'

export interface ImpressoVersionInfoProps {
  frontend: GitRepoInfo
  middleLayer: GitRepoInfo
}

defineProps<ImpressoVersionInfoProps>()
</script>

<i18n lang="json">
{
  "en": {
    "webApp": "Web App",
    "middleLayer": "API",
    "release": "Release"
  }
}
</i18n>

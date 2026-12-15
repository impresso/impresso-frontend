<template>
  <div class="AudioPlayer" :class="{ 'is-disabled': disabled }">
    <div class="audio-controls">
      <button
        @click="togglePlay"
        :disabled="disabled || !src"
        class="play-button"
        :aria-label="disabled ? 'Playback disabled' : isPlaying ? 'Pause' : 'Play'"
      >
        <Icon
          ref="antennaIcon"
          name="antennaSignal"
          class="antenna-signal"
          :class="{ 'is-playing': isPlaying }"
        />
        <span class="play-badge" aria-hidden="true">
          <Icon v-if="disabled" name="lock" class="badge-icon" :stroke-width="2" :scale="0.5" />
          <Icon
            v-else-if="isPlaying"
            name="pause"
            class="badge-icon is-filled"
            :stroke-width="2"
            :scale="0.5"
          />
          <Icon
            v-else
            name="play"
            class="badge-icon is-filled is-play"
            :stroke-width="2"
            :scale="0.5"
          />
        </span>
      </button>

      <div class="progress-container">
        <div
          class="progress-bar"
          :style="{
            width: `${(currentTime / duration) * 100 || 0}%`,
            backgroundColor: isPlaying ? '#007bff' : '#ccc'
          }"
        ></div>
        <input
          type="range"
          min="0"
          step="0.01"
          :max="duration"
          :value="currentTime"
          @input="seek"
          class="progress-bar-input"
          :disabled="disabled || !src"
        />
        <div class="time-display">
          <span class="current-time small">{{ formatTime(currentTime || 0) }}</span>
          <span class="duration small">{{ formatTime(duration) }}</span>
        </div>
      </div>
      <div class="volume-container" v-if="enableVolumeControls">
        <button @click="toggleMute" class="volume-button" :disabled="disabled">
          <span v-if="isMuted || volume === 0">🔇</span>
          <span v-else-if="volume < 0.5">🔉</span>
          <span v-else>🔊</span>
        </button>
        <input
          type="range"
          min="0"
          max="1"
          step="0.1"
          :value="volume"
          @input="setVolume"
          class="volume-slider"
          :disabled="disabled"
        />
      </div>
    </div>
    <audio
      ref="audioElement"
      :src="src"
      @loadedmetadata="onLoadedMetadata"
      @timeupdate="onTimeUpdate"
      @ended="onEnded"
      @error="onError"
      preload="metadata"
    />
  </div>
</template>
<script setup lang="ts">
import { nextTick, ref, watch, onMounted, onUnmounted } from 'vue'
import Icon from '@/components/base/Icon.vue'
import { formatTime } from './utils'

interface AudioPlayerProps {
  src?: string
  autoplay?: boolean
  loop?: boolean
  disabled?: boolean
  authToken?: string
  enableVolumeControls?: boolean
}
const props = withDefaults(defineProps<AudioPlayerProps>(), {
  src: '',
  autoplay: false,
  loop: false,
  disabled: false,
  authToken: '',
  enableVolumeControls: false
})
const isPlaying = defineModel<boolean>('isPlaying')
const currentTime = defineModel<number>('currentTime', { default: 0 })
const emit = defineEmits<{
  play: []
  pause: []
  ended: []
  error: [error: Event]
  timeupdate: [currentTime: number]
  loadedmetadata: [duration: number]
}>()

// Refs
const audioElement = ref<HTMLAudioElement | null>(null)
const antennaIcon = ref<InstanceType<typeof Icon> | null>(null)

const duration = ref(0)
const volume = ref(1)
const isMuted = ref(false)

watch(
  isPlaying,
  (playing, wasPlaying, onCleanup) => {
    const icon = antennaIcon.value?.$el as SVGElement | undefined
    if (!icon) return

    if (playing) {
      icon.style.transform = ''
      return
    }
    if (!wasPlaying) return

    // Preserve the current animated rotation until the playing class is removed.
    icon.style.transform = getComputedStyle(icon).transform
    let frame: number | undefined
    let cancelled = false
    onCleanup(() => {
      cancelled = true
      if (frame !== undefined) cancelAnimationFrame(frame)
    })
    nextTick(() => {
      if (cancelled) return
      // Commit the captured rotation before transitioning back to the default transform.
      getComputedStyle(icon).getPropertyValue('transform')
      frame = requestAnimationFrame(() => {
        icon.style.transform = ''
      })
    })
  },
  { flush: 'sync' }
)

watch(isPlaying, val => {
  if (!audioElement.value) return
  if (props.disabled) {
    audioElement.value.pause()
    if (val) isPlaying.value = false
    return
  }
  if (val) {
    audioElement.value.play()
  } else {
    audioElement.value.pause()
  }
})

watch(
  () => props.disabled,
  disabled => {
    if (!disabled || !audioElement.value) return
    const wasPlaying = isPlaying.value
    audioElement.value.pause()
    if (wasPlaying) {
      isPlaying.value = false
      emit('pause')
    }
  }
)

watch(currentTime, val => {
  if (!audioElement.value || !val) return
  if (Math.abs(audioElement.value.currentTime - val) > 0.5) {
    console.debug('[AudioPlayer] @currentTime from parent, seeking to:', val)
    audioElement.value.currentTime = val
    emit('timeupdate', val)
  }
})

// Methods
const togglePlay = () => {
  if (!audioElement.value || props.disabled) return
  if (isPlaying.value) {
    audioElement.value.pause()
    isPlaying.value = false
    emit('pause')
  } else {
    audioElement.value
      .play()
      .then(() => {
        isPlaying.value = true
        emit('play')
      })
      .catch(error => {
        console.error('Error playing audio:', error)
        emit('error', error)
      })
  }
}

const seek = (event: Event) => {
  if (!audioElement.value || props.disabled) return

  const target = event.target as HTMLInputElement
  const seekTime = parseFloat(target.value)
  console.debug('[AudioPlayer] Seeking to:', seekTime)
  currentTime.value = seekTime
  audioElement.value.currentTime = seekTime
  emit('timeupdate', seekTime)
}

const setVolume = (event: Event) => {
  if (!audioElement.value || props.disabled) return

  const target = event.target as HTMLInputElement
  const newVolume = parseFloat(target.value)
  volume.value = newVolume
  audioElement.value.volume = newVolume
  isMuted.value = newVolume === 0
}

const toggleMute = () => {
  if (!audioElement.value || props.disabled) return

  if (isMuted.value) {
    audioElement.value.volume = volume.value
    isMuted.value = false
  } else {
    audioElement.value.volume = 0
    isMuted.value = true
  }
}

// Event handlers
const onLoadedMetadata = () => {
  if (audioElement.value) {
    emit('loadedmetadata', audioElement.value.duration)
    duration.value = audioElement.value.duration
    if (props.autoplay && !props.disabled) {
      togglePlay()
    }
  }
}

const onTimeUpdate = () => {
  if (audioElement.value) {
    currentTime.value = audioElement.value.currentTime
    emit('timeupdate', audioElement.value.currentTime)
  }
}

const onEnded = () => {
  isPlaying.value = false
  if (props.loop && audioElement.value) {
    audioElement.value.currentTime = 0
    togglePlay()
  } else {
    emit('ended')
  }
}

const onError = (error: Event) => {
  console.error('Audio error:', error)
  emit('error', error)
}

// Lifecycle
onMounted(async () => {
  if (audioElement.value) {
    audioElement.value.volume = volume.value
  }
})

onUnmounted(() => {
  if (audioElement.value) {
    audioElement.value.pause()
  }
})
</script>

<style>
/* .AudioPlayer {
  background: #f5f5f5;
  border-radius: 8px;
  padding: 16px;
  box-shadow: var(--bs-box-shadow-sm, 0 2px 8px rgba(0, 0, 0, 0.1));
  max-width: 500px;
} */

.AudioPlayer .audio-controls {
  display: flex;
  align-items: center;
  gap: var(--spacer-2, 10px);
}
.AudioPlayer .play-button {
  position: relative;
  flex-shrink: 0;
  width: 48px;
  height: 48px;
  padding: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: transparent;
  color: var(--impresso-color-black, blue);
  border: 1px solid var(--impresso-color-black-alpha-20, blue);
  border-radius: 50%;
  cursor: pointer;
  transition: background-color 0.2s;
}

.AudioPlayer .play-button:hover:not(:disabled) {
  background: var(--impresso-color-vintage-purple-alpha-20, blue);
}

.AudioPlayer .play-button:disabled {
  background: transparent;
  opacity: 0.5;
  cursor: not-allowed;
}

/* Badge centered on the ring at ~45° (top-right) */
.AudioPlayer .play-badge {
  position: absolute;
  top: -2px;
  right: -2px;
  width: 18px;
  height: 18px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  background: var(--impresso-color-white, white);
  border: 1px solid var(--impresso-color-black-alpha-20, blue);
  pointer-events: none;
}

.AudioPlayer .badge-icon.is-filled {
  fill: currentColor;
}

/* optical centering for the triangle */
.AudioPlayer .badge-icon.is-play {
  margin-left: 1px;
}

.AudioPlayer .antenna-signal {
  position: absolute;
  inset: 0;
  margin: auto;
  pointer-events: none;
  transform-origin: center;
  transition: transform 0.5s var(--impresso-transition-ease, cubic-bezier(0.4, 0, 0.2, 1));
}

.AudioPlayer .antenna-signal.is-playing {
  animation: audio-player-spin 3s linear infinite;
}

@keyframes audio-player-spin {
  to {
    transform: rotate(360deg);
  }
}

@media (prefers-reduced-motion: reduce) {
  .AudioPlayer .antenna-signal,
  .AudioPlayer .antenna-signal.is-playing {
    animation: none;
    transition: none;
  }
}

.AudioPlayer .progress-container {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 4px;
  position: relative;
}

.AudioPlayer .progress-bar {
  position: absolute;
  height: 6px;
  background-color: var(--impresso-color-vintage-purple, blue) !important;
  pointer-events: none;
  border-radius: 3px;
  transition: none !important;
}
.AudioPlayer.is-disabled .progress-bar {
  background-color: var(--impresso-color-vintage-purple-alpha-20, blue) !important;
}

.AudioPlayer .progress-bar-input {
  width: 100%;
  height: 6px;
  border-radius: 3px;
  appearance: none;
  background: var(--impresso-color-vintage-purple-alpha-20, blue);
  outline: none;
  cursor: pointer;
}

.AudioPlayer .progress-bar-input:disabled {
  cursor: not-allowed;
  opacity: 0.5;
}

.AudioPlayer .progress-bar-input::-webkit-slider-thumb {
  appearance: none;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: var(--impresso-color-vintage-purple, blue);
  cursor: pointer;
  transition:
    left 0.2s ease,
    transform 0.2s ease;
  box-shadow: 0 0 0 4px var(--impresso-color-vintage-purple-alpha-20, blue);
}

.AudioPlayer .progress-bar-input:disabled::-webkit-slider-thumb {
  background: #999;
  box-shadow: none;
  cursor: not-allowed;
}

.AudioPlayer .progress-bar-input::-moz-range-thumb {
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: var(--impresso-color-vintage-purple, blue);
  cursor: pointer;
  border: none;
  transition:
    left 0.2s ease,
    transform 0.2s ease;

  box-shadow: 0 0 0 4px var(--impresso-color-vintage-purple-alpha-20, blue);
}

.AudioPlayer .progress-bar-input:disabled::-moz-range-thumb {
  background: #999;
  box-shadow: none;
  cursor: not-allowed;
}

.time-display {
  display: flex;
  justify-content: space-between;
}

.volume-container {
  display: flex;
  align-items: center;
  gap: 8px;
}

.volume-button {
  background: none;
  border: none;
  font-size: 16px;
  cursor: pointer;
  padding: 4px;
}

.AudioPlayer .volume-button:disabled {
  cursor: not-allowed;
  opacity: 0.5;
}

.volume-slider {
  width: 80px;
  height: 4px;
  border-radius: 2px;
  appearance: none;
  background: #ddd;
  outline: none;
  cursor: pointer;
}

.AudioPlayer .volume-slider:disabled {
  cursor: not-allowed;
  opacity: 0.5;
}

.volume-slider::-webkit-slider-thumb {
  appearance: none;
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background: #007bff;
  cursor: pointer;
}

.volume-slider::-moz-range-thumb {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background: #007bff;
  cursor: pointer;
  border: none;
}

.AudioPlayer .volume-slider:disabled::-webkit-slider-thumb,
.AudioPlayer .volume-slider:disabled::-moz-range-thumb {
  background: #999;
  cursor: not-allowed;
}
</style>

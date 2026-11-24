<template>
  <div ref="timeline" class="progress-bar-control">
    <div v-if="bars.length" class="waveform" :style="{ '--progress': progress, '--bar-count': bars.length }" aria-hidden="true">
      <span
        v-for="(level, index) in bars"
        :key="index"
        class="waveform-bar"
        :style="{ '--bar-index': index, height: `${level * 100}%` }"
      />
    </div>
    <VueSlider
      :class="{ 'waveform-active': bars.length }"
      :model-value="progress"
      :min="0"
      :max="1"
      :interval="0.00001"
      :height="3"
      :dot-size="10"
      :lazy="true"
      :contained="!bars.length"
      :disabled="playerStore.duration <= 0"
      :dot-options="{tooltip: 'always'}"
      :tooltip-formatter="formatter"
      @change="seek"
    />
  </div>
</template>
<script lang="ts">
  import { computed, defineComponent, ref, shallowRef, watch } from 'vue'
  import { useElementSize } from '@vueuse/core'
  import VueSlider from 'vue-slider-component'
  import { formatDuration } from '@/shared/utils'
  import { usePlayerStore } from '@/player/store'
  import { loadWaveform } from '@/player/waveform'

  export default defineComponent({
    components: {
      VueSlider,
    },
    setup() {
      const playerStore = usePlayerStore()
      const waveform = shallowRef<number[]>([])
      const timeline = ref<HTMLElement | null>(null)
      const { width } = useElementSize(timeline)
      const bars = computed(() => {
        const levels = waveform.value
        if (!levels.length) return []

        const count = Math.floor((width.value + 1) / 2)
        return Array.from({ length: count }, (_, index) => {
          const start = Math.floor(index * levels.length / count)
          const end = Math.floor((index + 1) * levels.length / count)
          return Math.max(...levels.slice(start, Math.max(start + 1, end)))
        })
      })

      watch(
        () => playerStore.track?.isStream ? undefined : playerStore.track?.url,
        async(url, _previousUrl, onCleanup) => {
          waveform.value = []
          if (!url) return

          const controller = new AbortController()
          onCleanup(() => controller.abort())
          try {
            const levels = await loadWaveform(url, controller.signal)
            if (!controller.signal.aborted) waveform.value = levels
          } catch {
            // Keep the standard timeline if the audio cannot be analysed.
          }
        },
        { immediate: true }
      )

      return {
        playerStore,
        timeline,
        bars,
      }
    },
    computed: {
      progress(): number {
        return this.playerStore.progress
      },
    },
    methods: {
      formatter(value: number): string {
        const duration = this.playerStore.duration
        const time = value * duration
        return `${formatDuration(time)} / ${formatDuration(duration)}`
      },
      seek(value: number) {
        this.playerStore.seek(value)
      },
    }
  })
</script>
<style scoped>
  .progress-bar-control {
    position: relative;
    flex: 1;
    min-width: 35px;
  }

  .waveform {
    position: absolute;
    inset: 0;
    display: grid;
    grid-template-columns: repeat(var(--bar-count), 1px);
    column-gap: 1px;
    align-items: center;
    height: 22px;
    margin: auto 0;
    pointer-events: none;
  }

  .waveform-bar {
    --played: calc((var(--progress) * var(--bar-count) - var(--bar-index)) * 100%);
    border-radius: 1px;
    background: linear-gradient(to right, var(--app-accent) var(--played), rgba(210, 219, 245, .34) var(--played));
  }

  .vue-slider.waveform-active {
    &:deep(.vue-slider-rail),
    &:deep(.vue-slider-process) {
      background: transparent !important;
    }
  }

  .vue-slider {
    cursor: pointer;

    /* rail */
    &:deep(.vue-slider-rail) {
      background-color: var(--bs-secondary);
      border-radius: 0;
    }
    &:deep(.vue-slider-process) {
      background-color: var(--bs-primary);
      border-radius: 0;
    }

    /* dot handle */
    &:deep(.vue-slider-dot-handle)  {
      background-color: var(--bs-primary);
    }
    &:deep(.vue-slider-dot-handle::after) {
      background-color: var(--bs-primary);
      opacity: 0.32;
      transform: translate(-50%, -50%) scale(1);
    }

    /* tooltip */
    &:not(:hover) :deep(.vue-slider-dot-tooltip) {
      display: none;
    }
    &:hover :deep(.vue-slider-dot-tooltip) {
      display: block;
    }
    &:deep(.vue-slider-dot-tooltip-inner) {
      background-color: var(--bs-primary);
      border-color: var(--bs-primary);
    }
    &:deep(.vue-slider-dot-tooltip-text) {
      display: block;
      transform: none;
      width: auto;
      height: auto;
      font-size: inherit;
    }
    &:deep(.vue-slider-dot-tooltip-inner) {
      font-size: inherit;
      white-space: nowrap;
      padding: 2px 5px;
      min-width: 20px;
      text-align: center;
      color: #fff;
      border-radius: 5px;
      border-color: var(--bs-primary);
      background-color: var(--bs-primary);
      box-sizing: content-box;
      transform: none;
    }
    &:deep(.vue-slider-dot-tooltip-inner::after) {
      content: "";
      position: absolute;
    }
    &:deep(.vue-slider-dot-tooltip-inner-top::after) {
      top: 100%;
      left: 50%;
      transform: translate(-50%, 0);
      height: 0;
      width: 0;
      border-color: transparent;
      border-style: solid;
      border-width: 5px;
      border-top-color: inherit;
    }
  }
</style>

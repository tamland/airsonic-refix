<template>
  <section class="page-banner" :class="{'page-banner-home': large}">
    <canvas ref="waveCanvas" class="banner-wave" aria-hidden="true" />
    <div class="banner-copy">
      <p v-if="eyebrow" class="banner-eyebrow">
        {{ eyebrow }}
      </p>
      <h1>{{ title }}<slot name="title-suffix" /></h1>
      <slot />
    </div>
  </section>
</template>

<script lang="ts">
  import { defineComponent, onBeforeUnmount, onMounted, ref } from 'vue'
  import { usePlayerStore } from '@/player/store'

  function waveEnvelope(position: number) {
    return 2.5 * Math.sin(Math.PI * position) ** 3
  }

  export default defineComponent({
    props: {
      title: { type: String, required: true },
      eyebrow: { type: String, default: '' },
      large: { type: Boolean, default: false },
    },
    setup() {
      const waveCanvas = ref<HTMLCanvasElement | null>(null)
      const playerStore = usePlayerStore()
      let frame = 0
      let observer: ResizeObserver | undefined
      let themeObserver: MutationObserver | undefined
      let reducedMotion = false
      let waveColor = '#202d50'
      let waveHighlight = '#202d50'
      const spectrum = new Uint8Array(1024)
      const rawFrequencyBands = new Float32Array(64)
      const frequencyBands = new Float32Array(64)
      const bandSmoothingWeights = [1, 4, 6, 4, 1]
      let bassEnvelope = 0
      let playbackBlend = 0
      let previousFrameTime = 0
      let wavePhase = 0
      let hasWaveClock = false
      let hasSpectrumData = false

      function drawIdleWave(context: CanvasRenderingContext2D, width: number, height: number, timestamp: number) {
        const phase = timestamp * 0.00035
        const center = height * 0.5
        const strands = 12

        for (let strand = 0; strand < strands; strand += 1) {
          const relative = strand / (strands - 1) - 0.5
          const emphasized = strand % 4 === 0
          context.beginPath()
          for (let x = 0; x <= width; x += 3) {
            const position = x / width
            const envelope = waveEnvelope(position)
            const twistPhase = position * Math.PI * 4 - phase * 0.35
            const twistedOffset = (
              relative * Math.cos(twistPhase) +
              Math.sin(twistPhase + relative * 2.4) * 0.28
            ) * 0.63
            const wave = Math.sin(position * Math.PI * 6.2 - phase + relative * 0.7) * 0.62 +
              Math.sin(position * Math.PI * 11.4 + phase * 0.72 + relative) * 0.23 +
              Math.sin(position * Math.PI * 2.8 - phase * 0.46) * 0.15
            const y = center + twistedOffset * height * 0.16 * envelope + wave * height * 0.06 * envelope
            if (x === 0) context.moveTo(x, y)
            else context.lineTo(x, y)
          }
          context.strokeStyle = waveHighlight
          context.globalAlpha = emphasized ? 1 : 0.7
          context.lineWidth = emphasized ? 1.05 : 0.72
          context.shadowColor = waveColor
          context.shadowBlur = emphasized ? 7 : 2
          context.stroke()
        }
        context.globalAlpha = 1
        context.shadowBlur = 0
      }

      function drawSpectrumWaveform(context: CanvasRenderingContext2D, width: number, height: number, phase: number) {
        const center = height * 0.5
        const strands = 12
        let midEnergy = 0
        for (let row = 18; row <= 39; row += 1) midEnergy += frequencyBands[row]
        midEnergy /= 22
        const spreadRatio = 0.24 + bassEnvelope * 0.1
        const deformation = 0.004 + midEnergy * 0.016

        for (let strand = 0; strand < strands; strand += 1) {
          const relative = strand / (strands - 1) - 0.5
          const emphasized = strand % 4 === 0
          context.beginPath()
          let previousX = 0
          let previousY = center + relative * height * 0.55 * frequencyBands[0]

          for (let x = 0; x <= width; x += 3) {
            const position = x / width
            const rowPosition = (1 - position) * (frequencyBands.length - 1)
            const lowerRow = Math.floor(rowPosition)
            const upperRow = Math.min(frequencyBands.length - 1, lowerRow + 1)
            const rowProgress = rowPosition - lowerRow
            const easedProgress = rowProgress * rowProgress * (3 - 2 * rowProgress)
            const spectralAmplitude = frequencyBands[lowerRow] * (1 - easedProgress) + frequencyBands[upperRow] * easedProgress
            const envelope = waveEnvelope(position)
            const twistPhase = position * Math.PI * 4 - phase * 0.35
            const twistedOffset = (
              relative * Math.cos(twistPhase) +
              Math.sin(twistPhase + relative * 2.4) * 0.28
            ) * 0.63
            const carrier = Math.sin(position * Math.PI * 7 - phase + relative * 0.6)
            const strandSpread = height * spectralAmplitude * spreadRatio * envelope
            const displacement = carrier * spectralAmplitude * height * deformation * envelope
            const y = center + twistedOffset * strandSpread + displacement

            if (x === 0) context.moveTo(x, y)
            else context.quadraticCurveTo(previousX, previousY, (previousX + x) * 0.5, (previousY + y) * 0.5)
            previousX = x
            previousY = y
          }
          context.lineTo(width, previousY)

          context.strokeStyle = waveHighlight
          context.globalAlpha = emphasized ? 1 : 0.8
          context.lineWidth = emphasized ? 1.15 : 0.72
          context.shadowColor = waveColor
          context.shadowBlur = emphasized ? 7 : 2
          context.stroke()
        }
        context.globalAlpha = 1
        context.shadowBlur = 0
      }

      function draw(timestamp = 0) {
        const canvas = waveCanvas.value
        const context = canvas?.getContext('2d')
        if (!canvas || !context) return

        const bounds = canvas.getBoundingClientRect()
        const ratio = Math.min(window.devicePixelRatio || 1, 2)
        const width = bounds.width
        const height = bounds.height
        if (!width || !height) return

        if (canvas.width !== Math.round(width * ratio) || canvas.height !== Math.round(height * ratio)) {
          canvas.width = Math.round(width * ratio)
          canvas.height = Math.round(height * ratio)
        }
        context.setTransform(ratio, 0, 0, ratio, 0, 0)
        context.clearRect(0, 0, width, height)

        const hasSpectrum = playerStore.readSpectrum(spectrum)
        const frameTime = timestamp || performance.now()
        const frameDuration = previousFrameTime === 0 ? 0 : frameTime - previousFrameTime
        previousFrameTime = frameTime
        if (!hasWaveClock) {
          wavePhase = frameTime * 0.00035
          hasWaveClock = true
        } else {
          wavePhase += frameDuration * (0.00035 + playbackBlend * 0.00035)
        }
        const blendStep = reducedMotion ? 1 : frameDuration / 1100
        const blendTarget = hasSpectrum ? 1 : 0
        playbackBlend += Math.sign(blendTarget - playbackBlend) * Math.min(Math.abs(blendTarget - playbackBlend), blendStep)

        if (hasSpectrum) {
          hasSpectrumData = true
          const maximumBin = Math.min(512, spectrum.length - 1)
          let currentBassEnergy = 0
          const bassBinCount = Math.min(9, spectrum.length)
          for (let bin = 1; bin < bassBinCount; bin += 1) {
            const normalized = Math.max(0, Math.min(1, (spectrum[bin] - 25) / 150))
            currentBassEnergy += Math.sqrt(normalized)
          }
          currentBassEnergy /= bassBinCount - 1
          if (currentBassEnergy < 0.07) currentBassEnergy = 0
          bassEnvelope += (currentBassEnergy - bassEnvelope) * (currentBassEnergy > bassEnvelope ? 0.42 : 0.12)

          for (let row = 0; row < frequencyBands.length; row += 1) {
            const frequencyPosition = 1 - row / (frequencyBands.length - 1)
            const bin = Math.max(1, Math.round(Math.exp(Math.log(maximumBin) * frequencyPosition)))
            const normalized = Math.max(0, Math.min(1, (spectrum[bin] - 26) / 150))
            rawFrequencyBands[row] = normalized < 0.015 ? 0 : Math.sqrt(normalized)
          }
          for (let row = 0; row < frequencyBands.length; row += 1) {
            let smoothedValue = 0
            for (let tap = 0; tap < bandSmoothingWeights.length; tap += 1) {
              const sampleRow = Math.max(0, Math.min(frequencyBands.length - 1, row + tap - 2))
              smoothedValue += rawFrequencyBands[sampleRow] * bandSmoothingWeights[tap]
            }
            const target = smoothedValue / 16
            const smoothing = target > frequencyBands[row] ? 0.42 : 0.12
            frequencyBands[row] += (target - frequencyBands[row]) * smoothing
          }
        }
        if (hasSpectrumData) drawSpectrumWaveform(context, width, height, wavePhase)
        else drawIdleWave(context, width, height, timestamp)
        if (!reducedMotion) frame = requestAnimationFrame(draw)
      }

      onMounted(() => {
        reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
        if (waveCanvas.value) {
          observer = new ResizeObserver(() => {
            cancelAnimationFrame(frame)
            draw()
          })
          observer.observe(waveCanvas.value)
        }
        const refreshThemeColors = () => {
          if (!waveCanvas.value) return
          const styles = getComputedStyle(waveCanvas.value)
          waveColor = styles.color
          waveHighlight = styles.borderTopColor
          cancelAnimationFrame(frame)
          draw()
        }
        themeObserver = new MutationObserver(refreshThemeColors)
        themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['style'] })
        refreshThemeColors()
        draw()
      })

      onBeforeUnmount(() => {
        cancelAnimationFrame(frame)
        observer?.disconnect()
        themeObserver?.disconnect()
      })

      return { waveCanvas }
    },
  })
</script>

<style scoped>
  .page-banner {
    min-height: 138px;
    padding: 24px 34px;
    margin: 0 0 26px;
    border-radius: 18px;
    overflow: hidden;
    position: relative;
    display: flex;
    align-items: center;
    isolation: isolate;
    color: #f6f7ff;
    --banner-gradient-color: color-mix(in srgb, var(--app-accent) 36%, var(--app-background-raised));
    --banner-highlight-color: color-mix(in srgb, var(--app-accent-soft) 48%, transparent);
    background:
      radial-gradient(ellipse at 94% 0%, var(--banner-highlight-color), transparent 64%),
      linear-gradient(115deg, var(--app-background) 8%, var(--banner-gradient-color) 74%, var(--app-background-raised));
    box-shadow: inset 0 2px 5px rgba(var(--app-accent-rgb), .08), 0 10px 24px rgba(5, 9, 23, .28);
  }
  .page-banner::after {
    content: '';
    position: absolute;
    z-index: 1;
    inset: 0;
    padding: 1px;
    border-radius: inherit;
    background: linear-gradient(155deg,
      color-mix(in srgb, var(--app-accent-soft) 26%, transparent),
      color-mix(in srgb, var(--app-accent-soft) 14%, transparent) 32%,
      color-mix(in srgb, var(--app-accent-soft) 5%, transparent) 68%,
      color-mix(in srgb, var(--app-accent-soft) 12%, transparent));
    mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
    mask-composite: exclude;
    pointer-events: none;
  }
  .banner-wave {
    color: var(--banner-gradient-color);
    border-top-color: var(--banner-highlight-color);
    position: absolute;
    z-index: 0;
    inset: 0;
    width: 100%;
    height: 100%;
    pointer-events: none;
    -webkit-mask-image: linear-gradient(90deg, transparent 0%, #000 20%, #000 100%);
    mask-image: linear-gradient(90deg, transparent 0%, #000 20%, #000 100%);
  }
  .banner-pattern path { stroke: var(--app-accent-soft); stroke-width: 1.5; stroke-opacity: .24; }
  .page-banner-home { min-height: 230px; padding: 34px; }
  .banner-copy { z-index: 2; position: relative; }
  .banner-copy h1,
  .banner-eyebrow { position: relative; z-index: 3; }
  .banner-copy :deep(.nav-underlined a),
  .banner-copy :deep(.nav-pill) {
    position: relative;
    z-index: 4;
    background: color-mix(in srgb, var(--app-accent) 14%, var(--app-background-surface));
    backdrop-filter: blur(14px) saturate(140%);
    -webkit-backdrop-filter: blur(14px) saturate(140%);
  }
  .banner-copy :deep(.nav-underlined a:hover),
  .banner-copy :deep(.nav-underlined a:focus-visible),
  .banner-copy :deep(.nav-pill:is(:hover, :focus-visible)) {
    border-color: rgba(var(--app-accent-rgb), .42);
    background: color-mix(in srgb, var(--app-accent) 26%, var(--app-background-surface));
  }
  .banner-copy :deep(.nav-underlined a.active),
  .banner-copy :deep(.nav-underlined a.router-link-active),
  .banner-copy :deep(.nav-pill[aria-checked='true']) {
    background: linear-gradient(120deg,
      color-mix(in srgb, var(--app-accent) 38%, var(--app-background-surface)),
      color-mix(in srgb, var(--app-accent) 22%, var(--app-background-surface)));
  }
  .banner-copy :deep(.btn:is(.btn-transparent, .btn-link):not(.overflow-menu-toggle)) {
    border-color: rgba(var(--app-accent-rgb), .34) !important;
    border-radius: 999px !important;
    background: linear-gradient(145deg,
      color-mix(in srgb, var(--app-accent) 24%, var(--app-background-surface)),
      color-mix(in srgb, var(--app-accent) 12%, var(--app-background-surface))) !important;
  }
  .banner-copy :deep(.btn:is(.btn-transparent, .btn-link):not(.overflow-menu-toggle):is(:hover, :focus-visible, :active)) {
    border-color: rgba(var(--app-accent-rgb), .58) !important;
    background: linear-gradient(145deg,
      color-mix(in srgb, var(--app-accent) 36%, var(--app-background-surface)),
      color-mix(in srgb, var(--app-accent) 22%, var(--app-background-surface))) !important;
  }
  .banner-eyebrow { font-size: .68rem; font-weight: 700; letter-spacing: .2em; color: #c5c9ea; margin: 0 0 6px; }
  h1 { font-size: clamp(2.25rem, 4vw, 3.35rem); letter-spacing: -.03em; font-weight: 600; margin: 0; text-shadow: 0 0 18px rgba(221, 228, 255, .2); }
  .page-banner-home h1 { font-size: clamp(3rem, 5vw, 4.2rem); }
  @media (max-width: 767px) {
    .page-banner { min-height: 120px; padding: 20px 24px; }
    .page-banner-home { min-height: 200px; padding: 24px; }
    .banner-copy { min-width: 0; }
    .banner-copy :deep(.nav-underlined) { flex-wrap: wrap; overflow: visible; }
    .banner-copy :deep(.banner-actions) { display: flex; flex-wrap: wrap; row-gap: .5rem; }
  }
</style>

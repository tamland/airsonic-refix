<template>
  <section class="page-banner" :class="{'page-banner-home': large}">
    <div v-if="showBannerGlow" ref="bannerGlow" class="banner-glow" aria-hidden="true" />
    <div class="banner-copy">
      <p v-if="eyebrow" class="banner-eyebrow">
        {{ eyebrow }}
      </p>
      <h1>{{ title }}<slot name="title-suffix" /></h1>
      <slot />
    </div>
    <div v-if="$slots.aside" class="banner-aside">
      <slot name="aside" />
    </div>
  </section>
</template>

<script lang="ts">
  import { computed, defineComponent, ref, watch } from 'vue'
  import { usePlayerStore } from '@/player/store'
  import { getPreference } from '@/shared/preferences'

  export default defineComponent({
    props: {
      title: { type: String, required: true },
      eyebrow: { type: String, default: '' },
      large: { type: Boolean, default: false },
    },
    setup() {
      const bannerGlow = ref<HTMLElement | null>(null)
      const showBannerGlow = computed(() => getPreference('ui.showWaveform') !== 'false')
      const playerStore = usePlayerStore()

      watch(bannerGlow, (element, _, onCleanup) => {
        if (!element) return
        const glow = element

        const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
        const bassBins = new Uint8Array(9)
        let frame = 0
        let bassAverage = 0
        let pulse = 0
        let previousTime = 0

        function animate(time: number) {
          const elapsed = previousTime ? Math.min(time - previousTime, 50) : 16
          previousTime = time
          let target = 0

          if (playerStore.readSpectrum(bassBins)) {
            let bass = 0
            for (let bin = 1; bin < bassBins.length; bin += 1) {
              bass += Math.max(0, bassBins[bin] - 25) / 230
            }
            bass /= bassBins.length - 1
            const onset = Math.max(0, bass - bassAverage)
            bassAverage += (bass - bassAverage) * (1 - Math.exp(-elapsed / 220))
            target = Math.min(1, bass * 0.3 + onset * 4.5)
          }

          const timeConstant = target > pulse ? 20 : 130
          pulse += (target - pulse) * (1 - Math.exp(-elapsed / timeConstant))
          glow.style.setProperty('--banner-pulse', pulse.toFixed(3))

          if (playerStore.isPlaying || pulse > 0.005) {
            frame = requestAnimationFrame(animate)
          } else {
            reset()
          }
        }

        function reset() {
          cancelAnimationFrame(frame)
          frame = 0
          previousTime = 0
          bassAverage = 0
          pulse = 0
          glow.style.removeProperty('--banner-pulse')
        }

        function updateAnimation() {
          if (motion.matches) reset()
          else if (playerStore.isPlaying && !frame) frame = requestAnimationFrame(animate)
        }

        const stopWatchingPlayback = watch(() => playerStore.isPlaying, updateAnimation, { immediate: true })
        motion.addEventListener('change', updateAnimation)
        onCleanup(() => {
          stopWatchingPlayback()
          motion.removeEventListener('change', updateAnimation)
          reset()
        })
      }, { flush: 'post' })

      return { bannerGlow, showBannerGlow }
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
  .banner-glow {
    --banner-pulse: 0;
    position: absolute;
    z-index: 0;
    inset: 0;
    pointer-events: none;
    mask-image: linear-gradient(to right, transparent 40%, #000 78%);
  }
  .banner-glow::before {
    content: '';
    position: absolute;
    inset: 0 0 0 48%;
    background: radial-gradient(ellipse at right bottom,
      var(--app-background),
      color-mix(in srgb, var(--app-background) 65%, transparent) 38%,
      transparent 72%);
    opacity: calc(.22 + var(--banner-pulse) * .546);
    transform: scale(calc(1 + var(--banner-pulse) * .336));
    transform-origin: right bottom;
  }
  .page-banner-home { min-height: 230px; padding: 34px; }
  .banner-copy { z-index: 2; position: relative; }
  .banner-aside {
    position: relative;
    z-index: 2;
    flex: 0 1 340px;
    min-width: 0;
    margin-inline-start: auto;
  }
  .page-banner:has(.banner-aside) { gap: 24px; }
  .banner-copy h1,
  .banner-eyebrow { position: relative; z-index: 3; }
  .banner-copy :deep(.nav-underlined a),
  .banner-copy :deep(.nav-pill) {
    position: relative;
    z-index: 4;
  }
  .banner-copy :deep(.nav-underlined a.active),
  .banner-copy :deep(.nav-underlined a.router-link-active),
  .banner-copy :deep(.nav-pill[aria-checked='true']) {
    background: linear-gradient(120deg,
      color-mix(in srgb, var(--app-accent) 38%, var(--app-background-surface)),
      color-mix(in srgb, var(--app-accent) 22%, var(--app-background-surface)));
  }
  .banner-eyebrow { font-size: .68rem; font-weight: 700; letter-spacing: .2em; color: #c5c9ea; margin: 0 0 6px; text-transform: uppercase; }
  h1 { font-size: clamp(2.25rem, 4vw, 3.35rem); letter-spacing: -.03em; font-weight: 600; margin: 0; text-shadow: 0 0 18px rgba(221, 228, 255, .2); }
  .page-banner-home h1 { font-size: clamp(3rem, 5vw, 4.2rem); }
  @media (max-width: 767px) {
    .page-banner { min-height: 120px; padding: 20px 24px; }
    .page-banner-home { min-height: 200px; padding: 24px; }
    .page-banner:has(.banner-aside) { flex-direction: column; align-items: stretch; }
    .banner-aside { flex: auto; margin-inline-start: 0; }
    .banner-copy { min-width: 0; }
    .banner-copy :deep(.nav-underlined) { flex-wrap: wrap; overflow: visible; }
    .banner-copy :deep(.banner-actions) { display: flex; flex-wrap: wrap; row-gap: .5rem; }
  }
</style>

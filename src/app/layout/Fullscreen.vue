<template>
  <main class="fullscreen-layout p-3">
    <slot />
  </main>
</template>
<script lang="ts">
  import { defineComponent } from 'vue'
  import appearance from '@/app/appearance'

  export default defineComponent({
    mixins: [appearance],
  })
</script>
<style scoped>
  .fullscreen-layout {
    position: relative;
    isolation: isolate;
    overflow: hidden;
    display: grid;
    place-items: center;
    min-height: 100vh;
    min-height: 100dvh;
    background: var(--app-background);
  }

  .fullscreen-layout::before {
    content: '';
    position: absolute;
    inset: -18%;
    z-index: -1;
    pointer-events: none;
    background:
      radial-gradient(ellipse at 24% 68%, rgba(var(--app-accent-rgb), .52), transparent 49%),
      radial-gradient(ellipse at 76% 26%, color-mix(in srgb, var(--app-accent-soft) 34%, transparent), transparent 46%),
      radial-gradient(ellipse at 72% 82%, rgba(42, 115, 218, .3), transparent 42%);
  }

  @media (prefers-reduced-motion: no-preference) {
    .fullscreen-layout::before {
      animation: fullscreen-gradient-drift 18s ease-in-out infinite alternate;
    }
  }

  @keyframes fullscreen-gradient-drift {
    from { transform: translate(-8%, 6%); }
    to { transform: translate(8%, -6%); }
  }
</style>

<template>
  <div class="d-flex flex-column flex-md-row align-items-center position-relative mb-3">
    <div class="backdrop" />
    <div class="hero-artwork" :class="{'hero-artwork-tinted': tintArtwork}">
      <img v-if="image" :src="image">
      <img v-else src="@/shared/assets/fallback.svg">
      <span v-if="tintArtwork" class="hero-artwork-tint" />
    </div>
    <div class="d-flex flex-column align-items-center align-items-md-start pt-4 pt-md-0 ps-md-4 pb-1 text-center text-md-start">
      <slot />
    </div>
  </div>
</template>
<script lang="ts">
  import { defineComponent } from 'vue'
  import fallbackImage from '@/shared/assets/fallback.svg'

  export default defineComponent({
    props: {
      image: { type: String, default: null },
      tintArtwork: { type: Boolean, default: false },
    },
    computed: {
      backgroundImage(): string {
        return `url('${this.image || fallbackImage}')`
      }
    },
  })
</script>
<style scoped>
  img {
    display: block;
    width: 300px;
    height: auto;
    max-width: 75%;
    aspect-ratio: 1;
    object-fit: cover;
  }
  .hero-artwork { position: relative; flex: 0 0 auto; max-width: 75%; overflow: hidden; border-radius: 16px; box-shadow: 0 8px 24px rgba(3, 8, 22, .3); }
  .hero-artwork img { max-width: 100%; }
  .hero-artwork-tint { position: absolute; inset: 0; background: var(--app-accent); opacity: var(--app-artwork-tint-opacity); mix-blend-mode: color; pointer-events: none; transition: opacity .2s ease; }
  .hero-artwork-tinted:hover .hero-artwork-tint { opacity: 0; }
  .backdrop {
    position: absolute;
    z-index: -1;
    width: 100%;
    top: -50%;
    height: calc(100% + 300px);

    transform: scale(1.025);
    filter: blur(8px);
    opacity: 0.25;

    background-size: max(100%, 1000px) auto;
    background-position: center center;
    background-repeat: no-repeat;

    background-image:
      linear-gradient(to bottom, transparent, black),
      v-bind(backgroundImage);
  }
</style>

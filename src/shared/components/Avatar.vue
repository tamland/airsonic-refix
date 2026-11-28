<template>
  <span class="rounded-circle avatar">
    <img v-if="src" v-show="imageLoaded" :key="src" class="avatar-image" :src="src" alt="" @load="imageLoaded = true" @error="imageLoaded = false">
    <slot v-if="!imageLoaded" />
  </span>
</template>
<script setup lang="ts">
  import { ref, watch } from 'vue'

  const props = defineProps<{ src?: string }>()
  const imageLoaded = ref(false)

  watch(() => props.src, () => {
    imageLoaded.value = false
  })
</script>
<style scoped>
  .avatar {
    background-color: var(--app-background-surface);
    isolation: isolate;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    vertical-align: middle;
    flex-shrink: 0;
    width: 2.5rem;
    height: 2.5rem;
    font-size: inherit;
    font-weight: 400;
    line-height: 1;
    max-width: 100%;
    max-height: auto;
    text-align: center;
    overflow: visible;
    position: relative;
  }
  .avatar > * {
    display: block;
  }
  .avatar-image {
    width: 100%;
    height: 100%;
    border-radius: inherit;
    object-fit: cover;
  }
  .avatar::after {
    content: '';
    position: absolute;
    inset: 0;
    border-radius: inherit;
    background-color: var(--app-accent);
    opacity: var(--app-artwork-tint-opacity);
    mix-blend-mode: color;
    pointer-events: none;
    transition: opacity .2s ease;
  }
  .avatar:hover::after { opacity: 0; }
</style>

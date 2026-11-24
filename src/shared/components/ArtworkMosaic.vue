<template>
  <div ref="artwork" class="artwork-mosaic" :class="{ 'artwork-mosaic-grid': covers.length > 1 }">
    <template v-if="covers.length">
      <img v-for="cover in covers" :key="cover" :src="cover" alt=""
           @error="covers = covers.filter(image => image !== cover)">
    </template>
    <img v-else src="@/shared/assets/fallback.svg" alt="">
  </div>
</template>

<script lang="ts">
  import { onMounted, ref } from 'vue'
  import type { Ref } from 'vue'
  import { useIntersectionObserver } from '@vueuse/core'
  import { useAuth } from '@/auth/service'

  const artworkCache = new Map<string, { version: string, covers: Ref<string[]>, requested: boolean }>()
</script>

<script setup lang="ts">
  interface ArtworkMosaicProps {
    cacheId: string
    version?: string
    load: () => Promise<string[]>
  }

  const props = withDefaults(defineProps<ArtworkMosaicProps>(), { version: '' })
  const auth = useAuth()
  const artwork = ref<HTMLElement | null>(null)
  const cacheKey = JSON.stringify([auth.server, auth.username, props.cacheId])
  const cached = artworkCache.get(cacheKey)
  const cachedArtwork = cached?.version === props.version
    ? cached
    : { version: props.version, covers: ref<string[]>([]), requested: false }
  artworkCache.set(cacheKey, cachedArtwork)
  const { covers } = cachedArtwork

  async function loadCovers() {
    if (cachedArtwork.requested) {
      return
    }
    cachedArtwork.requested = true

    try {
      covers.value = await props.load()
    } catch {
      cachedArtwork.requested = false
    }
  }

  const { isSupported, stop } = useIntersectionObserver(artwork, ([entry]) => {
    if (entry?.isIntersecting) {
      stop()
      loadCovers()
    }
  })

  onMounted(() => {
    if (!isSupported.value) {
      loadCovers()
    }
  })
</script>

<style scoped>
  .artwork-mosaic {
    position: absolute;
    inset: 0;
  }

  .artwork-mosaic-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    grid-auto-rows: minmax(0, 1fr);
  }

  .artwork-mosaic-grid img {
    position: static;
  }

  .artwork-mosaic-grid img:last-child:nth-child(3) {
    grid-column: span 2;
  }
</style>

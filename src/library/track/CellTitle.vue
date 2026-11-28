<template>
  <td>
    <div :class="{'d-flex align-items-center gap-2': showArtwork}">
      <img v-if="showArtwork" class="track-cover rounded" :src="track.image || fallbackArtwork" alt="" loading="lazy" draggable="false" width="40" height="40">
      <div>
        <slot>{{ track.title }}</slot>
        <div v-if="track.description" class="text-muted">
          <small>{{ track.description }}</small>
        </div>
        <div v-else-if="track.artists.length" class="d-lg-none text-muted">
          <small>{{ formatArtists(track.artists) }}</small>
        </div>
      </div>
    </div>
  </td>
</template>
<script lang="ts">
  import { defineComponent } from 'vue'
  import fallbackArtwork from '@/shared/assets/fallback.svg'
  import { formatArtists } from '@/shared/utils'

  export default defineComponent({
    props: {
      track: { type: Object, required: true },
      showArtwork: { type: Boolean, default: false },
    },
    setup() {
      return { fallbackArtwork }
    },
    methods: {
      formatArtists
    }
  })
</script>
<style scoped>
  .track-cover { flex: none; object-fit: cover; }
</style>

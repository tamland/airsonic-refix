<template>
  <td class="d-none d-lg-table-cell">
    <template v-for="(artist, index) in track.artists">
      <span v-if="index > 0" :key="`${artist.id || artist.name}-separator`">, </span>
      <router-link v-if="artist.id" :key="artist.id" :to="{name: 'artist', params: { id: artist.id }}" @click.stop>
        {{ artist.name }}
      </router-link>
      <span v-else :key="artist.name">
        {{ artist.name }}
      </span>
    </template>
  </td>
</template>
<script lang="ts">
  import { defineComponent, PropType } from 'vue'
  import { Track } from '@/shared/api'

  export default defineComponent({
    props: {
      track: { type: Object as PropType<Track>, required: true },
    },
  })
</script>

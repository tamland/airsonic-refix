<template>
  <BApp>
    <component :is="layout">
      <router-view v-slot="{ Component, route }">
        <keep-alive max="3" exclude="AlbumDetails">
          <component :is="Component" :key="route.fullPath" />
        </keep-alive>
      </router-view>
    </component>
    <Player>
      <ErrorToasts />
    </Player>
  </BApp>
</template>
<script lang="ts">
  import { defineComponent } from 'vue'
  import ErrorToasts from './ErrorToasts.vue'
  import Default from '@/app/layout/Default.vue'
  import Fullscreen from '@/app/layout/Fullscreen.vue'
  import Player from '@/player/Player.vue'

  export default defineComponent({
    components: {
      ErrorToasts,
      Default,
      Fullscreen,
      Player,
    },
    computed: {
      layout(): string {
        return (this as any).$route.meta.layout || 'Default'
      }
    }
  })
</script>

<template>
  <BApp>
    <component :is="layout">
      <router-view v-slot="{ Component, route }">
        <keep-alive max="3" exclude="AlbumDetails">
          <component :is="Component" :key="route.fullPath" />
        </keep-alive>
      </router-view>
    </component>
    <Player v-if="$route.name && $route.name !== 'login'">
      <AppToasts class="bottom-100" />
    </Player>
    <AppToasts v-else class="position-fixed bottom-0" />
  </BApp>
</template>
<script lang="ts">
  import { defineComponent } from 'vue'
  import AppToasts from './AppToasts.vue'
  import Default from '@/app/layout/Default.vue'
  import Fullscreen from '@/app/layout/Fullscreen.vue'
  import Player from '@/player/Player.vue'

  export default defineComponent({
    components: {
      AppToasts,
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

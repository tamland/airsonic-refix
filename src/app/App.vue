<template>
  <BApp>
    <component :is="layout">
      <router-view v-slot="{ Component }">
        <keep-alive max="3">
          <component :is="Component" :key="$route.fullPath" />
        </keep-alive>
      </router-view>
    </component>
    <Player />
    <ErrorToast />
  </BApp>
</template>
<script lang="ts">
  import { defineComponent } from 'vue'
  import ErrorToast from './ErrorToast.vue'
  import Default from '@/app/layout/Default.vue'
  import Fullscreen from '@/app/layout/Fullscreen.vue'
  import Player from '@/player/Player.vue'

  export default defineComponent({
    components: {
      ErrorToast,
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

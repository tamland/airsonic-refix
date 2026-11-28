<template>
  <TransitionGroup
    name="app-toast"
    tag="div"
    class="toast-container bottom-100 end-0 p-3 d-flex flex-column-reverse gap-2 overflow-auto">
    <ErrorToast
      v-for="{ id, error } in store.errors"
      :key="`error-${id}`"
      :error="error"
      class="mb-0 flex-shrink-0"
      @dismiss="store.dismissError(id)" />
    <PlaybackToast
      v-for="{ id, entry } in activity.notifications"
      :key="`playback-${id}`"
      :entry="entry"
      class="mb-0 flex-shrink-0"
      @dismiss="activity.dismissNotification(id)"
    />
  </TransitionGroup>
</template>
<script setup lang="ts">
  import { useMainStore } from '@/shared/store'
  import { usePlaybackActivity } from '@/shared/playbackActivity'
  import ErrorToast from './ErrorToast.vue'
  import PlaybackToast from './PlaybackToast.vue'

  const store = useMainStore()
  const activity = usePlaybackActivity()
</script>
<style scoped>
  .toast-container {
    max-height: 65dvh;
  }

  .app-toast-leave-active {
    pointer-events: none;
  }

  @media (prefers-reduced-motion: no-preference) {
    .app-toast-leave-active {
      transition: opacity .2s ease;
    }

    .app-toast-leave-to {
      opacity: 0;
    }
  }
</style>

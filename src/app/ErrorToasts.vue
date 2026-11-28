<template>
  <TransitionGroup
    name="error-toast"
    tag="div"
    class="toast-container bottom-100 end-0 p-3 d-flex flex-column-reverse gap-2 overflow-auto">
    <ErrorToast
      v-for="{ id, error } in store.errors"
      :key="id"
      :error="error"
      class="mb-0 flex-shrink-0"
      @dismiss="store.dismissError(id)" />
  </TransitionGroup>
</template>
<script setup lang="ts">
  import { useMainStore } from '@/shared/store'
  import ErrorToast from './ErrorToast.vue'

  const store = useMainStore()
</script>
<style scoped>
  .toast-container {
    max-height: 65dvh;
  }

  .error-toast-leave-active {
    pointer-events: none;
  }

  @media (prefers-reduced-motion: no-preference) {
    .error-toast-leave-active {
      transition: opacity .2s ease;
    }

    .error-toast-leave-to {
      opacity: 0;
    }
  }
</style>

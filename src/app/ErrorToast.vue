<template>
  <div class="toast show" role="alert">
    <div class="toast-body">
      <div class="d-flex align-items-start gap-2">
        <div class="flex-grow-1">
          <h2 class="d-inline fs-6 mb-0">
            {{ $t('error') }}:
          </h2>
          <p class="d-inline mb-0">
            {{ ' ' + error.message }}
          </p>
        </div>
        <button
          type="button"
          class="btn btn-transparent rounded-circle toast-close"
          :aria-label="$t('close')"
          @click="emit('dismiss')">
          <Icon icon="x" />
        </button>
      </div>
      <details v-if="error.stack" class="mt-2" @toggle="onStackToggle">
        <summary class="text-decoration-underline">
          {{ $t('stackTrace') }}
        </summary>
        <pre class="mb-0 mt-2 p-2 rounded-3" tabindex="0">{{ error.stack }}</pre>
      </details>
    </div>
  </div>
</template>
<script setup lang="ts">
  import { ref, watch } from 'vue'

  defineProps<{ error: Pick<Error, 'message' | 'stack'> }>()
  const emit = defineEmits<{ dismiss: [] }>()
  const stackExpanded = ref(false)

  watch(stackExpanded, (expanded, _, onCleanup) => {
    if (expanded) return
    const timeout = window.setTimeout(() => emit('dismiss'), 3000)
    onCleanup(() => window.clearTimeout(timeout))
  }, { immediate: true })

  function onStackToggle(event: Event) {
    if (event.currentTarget instanceof HTMLDetailsElement) {
      stackExpanded.value = event.currentTarget.open
    }
  }
</script>
<style scoped>
  .toast {
    --bs-toast-color: var(--bs-body-color);
    --bs-toast-bg: var(--app-background-surface);
    --bs-toast-border-color: rgba(176, 190, 232, .13);
    --bs-toast-border-radius: 1rem;
    overflow-wrap: anywhere;
  }

  .toast-close {
    display: grid;
    flex: none;
    place-items: center;
    width: 1.75rem;
    height: 1.75rem;
    padding: 0;
  }

  summary {
    color: var(--app-accent-soft);
    cursor: pointer;
  }

  pre {
    background-color: var(--app-background-raised);
    max-height: min(12rem, 30dvh);
    overflow: auto;
    white-space: pre-wrap;
  }
</style>

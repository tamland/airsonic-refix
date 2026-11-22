<template>
  <div class="d-flex flex-column align-items-center pt-5">
    <Icon :icon="icon" class="empty-icon" />
    <div class="mt-4 text-muted">
      <slot>
        {{ label || 'Empty' }}
      </slot>
    </div>
  </div>
</template>
<script lang="ts">
  import { defineComponent } from 'vue'

  export default defineComponent({
    props: {
      icon: { type: String, default: 'stack' },
      label: { type: String, default: 'Empty' },
    },
  })
</script>
<style scoped>
  .empty-icon{
    font-size: 8em;
    color: var(--app-accent);
    filter: drop-shadow(0 0 14px rgba(var(--app-accent-rgb), .28));
  }
</style>

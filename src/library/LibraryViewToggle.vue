<template>
  <button
    type="button" class="nav-pill library-view-toggle" role="switch"
    :aria-checked="listView" @click="listView = !listView"
  >
    {{ $t('listView') }}
    <span class="switch-track" aria-hidden="true" />
  </button>
</template>

<script setup lang="ts">
  const listView = defineModel<boolean>({ required: true })
</script>

<style scoped>
  .library-view-toggle {
    display: inline-flex;
    align-items: center;
    gap: .625rem;
    white-space: nowrap;
  }
  .library-view-toggle:focus-visible {
    outline: 2px solid currentColor;
    outline-offset: 2px;
  }
  .switch-track {
    display: flex;
    align-items: center;
    width: 2.125rem;
    height: 1.25rem;
    padding: .125rem;
    border-radius: 999px;
    background: rgba(188, 203, 242, .28);
    transition: background-color .18s ease;
  }
  .switch-track::before {
    content: '';
    width: 1rem;
    height: 1rem;
    border-radius: 50%;
    background: #fff;
    box-shadow: 0 1px 4px rgba(3, 8, 22, .35);
    transition: transform .18s ease;
  }
  .library-view-toggle[aria-checked='true'] .switch-track {
    background: var(--app-accent);
  }
  .library-view-toggle[aria-checked='true'] .switch-track::before {
    transform: translateX(.875rem);
  }
  @media (prefers-reduced-motion: reduce) {
    .library-view-toggle,
    .switch-track,
    .switch-track::before { transition: none; }
  }
</style>

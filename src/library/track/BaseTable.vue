<template>
  <table class="table table-hover table-borderless table-numbered">
    <slot />
  </table>
</template>
<style scoped>
  .table-numbered {
    font-variant-numeric: tabular-nums;
    border-collapse: separate;
    border-spacing: 0 .375rem;
  }

  .table-numbered :deep(thead tr) {
    cursor: default;
    font-size: .8rem;
    text-transform: none;
  }

  .table-numbered :deep(thead th) {
    --bs-table-bg: rgba(188, 203, 242, .09);
    padding-block: .5rem;
    color: #cbd3eb;
    font-weight: 600;
  }

  .table-numbered :deep(tbody td) {
    --bs-table-bg: var(--app-background-surface);
    padding-block: .375rem;
  }

  .table-numbered :deep(thead th),
  .table-numbered :deep(tbody td) {
    padding-inline: .625rem;
    vertical-align: middle;
  }

  .table-numbered :deep(thead th:first-child),
  .table-numbered :deep(tbody td:first-child) {
    padding-inline: 0;
    border-radius: .5rem 0 0 .5rem;
  }

  .table-numbered :deep(thead th:first-child) {
    padding-inline-start: var(--track-number-header-inset, 0px);
  }

  .table-numbered :deep(thead th:last-child),
  .table-numbered :deep(tbody td:last-child) {
    border-radius: 0 .5rem .5rem 0;
  }
</style>

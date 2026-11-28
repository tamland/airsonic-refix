<template>
  <span class="artwork-banner-pill">
    <Icon :icon="icon" aria-hidden="true" />
    {{ $tc(label, count, displayCount) }}
  </span>
</template>

<script setup lang="ts">
  import type { PluralKey } from '@/shared/i18n'

  defineProps<{
    icon: string
    label: PluralKey
    count: number
    displayCount?: number | string
  }>()
</script>

<style scoped src="./artwork-banner.css"></style>

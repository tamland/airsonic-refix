<template>
  <label class="d-flex align-items-center justify-content-between gap-2">
    <span>{{ $t('language') }}</span>
    <select v-model="languagePreference" class="form-select language-select">
      <option value="">{{ $t(configuredLocale ? 'deploymentDefault' : 'browserDefault') }}</option>
      <option v-for="language in languages" :key="language.code" :value="language.code" :lang="language.code">
        {{ language.name }}
      </option>
    </select>
  </label>
</template>

<script setup lang="ts">
  import { configuredLocale, languagePreference, languages } from '@/shared/i18n'
</script>

<style scoped>
  .language-select {
    width: auto;
    min-width: 0;
    max-width: 70%;
    border-radius: .75rem;
    border-color: rgba(var(--app-accent-rgb), .4);
    background-color: var(--app-background-raised);
    padding-block: .45rem;
  }
  .language-select:hover, .language-select:focus {
    border-color: var(--app-accent-soft);
  }
  .language-select:focus {
    box-shadow: 0 0 0 .2rem rgba(var(--app-accent-rgb), .2);
  }
</style>

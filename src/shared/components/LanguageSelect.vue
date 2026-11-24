<template>
  <label class="d-flex align-items-center justify-content-between gap-2">
    <span>{{ $t('language') }}</span>
    <select v-model="languagePreference" class="form-select form-select-sm w-auto">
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

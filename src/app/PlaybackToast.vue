<template>
  <div class="toast show playback-toast">
    <div class="toast-body d-flex gap-2 align-items-start">
      <div v-if="entry.coverArt" class="playback-toast-artwork" aria-hidden="true">
        <img :src="$api.getCoverArtUrlForId(entry.coverArt)" alt="">
        <span class="artwork-banner-artwork-tint" />
      </div>
      <div class="playback-toast-copy flex-grow-1" role="status">
        <div class="playback-toast-listener">
          <Icon icon="headphones" />
          {{ $t('listenerStartedPlaying', {name: entry.username}) }}
        </div>
        <router-link
          class="playback-toast-track"
          :to="{name: 'track', params: {id: entry.id}}"
          :title="entry.title"
        >
          {{ entry.title }}
        </router-link>
        <div v-if="entry.album || entry.artist" class="playback-toast-meta">
          {{ [entry.album, entry.artist].filter(Boolean).join(' · ') }}
        </div>
      </div>
      <button
        type="button"
        class="btn btn-transparent rounded-circle playback-toast-close"
        :aria-label="$t('close')"
        @click="emit('dismiss')"
      >
        <Icon icon="x" />
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
  import { useTimeoutFn } from '@vueuse/core'
  import type { NowPlayingEntry } from '@/shared/api'

  defineProps<{ entry: NowPlayingEntry }>()
  const emit = defineEmits<{ dismiss: [] }>()
  useTimeoutFn(() => emit('dismiss'), 6000)
</script>

<style scoped src="@/shared/components/artwork-banner.css"></style>
<style scoped>
  .playback-toast {
    --bs-toast-color: var(--bs-body-color);
    --bs-toast-bg: var(--app-background-surface);
    --bs-toast-border-color: color-mix(in srgb, var(--app-accent-soft) 28%, transparent);
    --bs-toast-border-radius: 1rem;
    overflow-wrap: anywhere;
  }
  .playback-toast-artwork {
    position: relative;
    isolation: isolate;
    overflow: hidden;
    flex: none;
    width: 52px;
    height: 52px;
    border-radius: 6px;
  }
  .playback-toast-artwork img { display: block; width: 100%; height: 100%; object-fit: cover; }
  .playback-toast-artwork:hover .artwork-banner-artwork-tint { opacity: 0; }
  .playback-toast-copy { min-width: 0; }
  .playback-toast-listener { font-size: .8rem; color: var(--app-accent-soft); }
  .playback-toast-track { display: block; color: inherit; font-weight: 600; }
  .playback-toast-meta { font-size: .8rem; color: #c5c9ea; }
  .playback-toast-close {
    display: grid;
    flex: none;
    place-items: center;
    width: 1.75rem;
    height: 1.75rem;
    padding: 0;
  }
</style>

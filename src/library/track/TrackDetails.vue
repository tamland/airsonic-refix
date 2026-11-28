<template>
  <ContentLoader :loading="loading">
    <template v-if="track">
      <PageBanner :title="track.title" :eyebrow="$t('track')" />
      <TrackList :tracks="[track]" show-format />
    </template>
    <template v-else>
      <p role="alert">
        {{ $t('couldNotLoadThisTrack') }}
      </p>
      <b-button variant="primary" @click="loadTrack">
        {{ $t('retry') }}
      </b-button>
    </template>
  </ContentLoader>
</template>

<script setup lang="ts">
  import { ref } from 'vue'
  import { useApi } from '@/shared'
  import { Track } from '@/shared/api'
  import PageBanner from '@/shared/components/PageBanner.vue'
  import TrackList from './TrackList.vue'

  const props = defineProps<{ id: string }>()
  const api = useApi()
  const track = ref<Track>()
  const loading = ref(true)

  async function loadTrack() {
    loading.value = true
    try {
      track.value = await api.getTrackDetails(props.id)
    } catch {
      track.value = undefined
    } finally {
      loading.value = false
    }
  }

  loadTrack()
</script>

<template>
  <b-modal
    v-if="addition"
    v-model="visible"
    :title="$t('duplicateTracks')"
    :ok-only="false"
    :ok-title="$t('addAnyway')"
    @ok="confirm"
    @hidden="next"
  >
    <p v-if="addition.trackIds.length === 1">
      {{ $t('duplicateTrack', { playlist: addition.playlistName }) }}
    </p>
    <p v-else>
      {{ $t('duplicateTracksPrompt', { playlist: addition.playlistName }) }}
    </p>
  </b-modal>
</template>

<script setup lang="ts">
  import { computed, ref, watch } from 'vue'
  import { usePlaylistStore } from './store'

  const playlistStore = usePlaylistStore()
  const addition = computed(() => playlistStore.duplicateAdditions[0])
  const visible = ref(false)

  watch(addition, value => {
    visible.value = Boolean(value)
  }, { immediate: true })

  function confirm() {
    if (addition.value) {
      const { playlistId, trackIds } = addition.value
      return playlistStore.addTracks(playlistId, trackIds, true)
    }
  }

  function next() {
    playlistStore.duplicateAdditions.shift()
  }
</script>

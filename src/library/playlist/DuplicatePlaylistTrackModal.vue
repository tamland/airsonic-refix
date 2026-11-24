<template>
  <b-modal
    v-if="addition"
    v-model="visible"
    title="Duplicate tracks"
    :ok-only="false"
    ok-title="Add anyway"
    @ok="confirm"
    @hidden="next"
  >
    <p v-if="addition.trackIds.length === 1">
      This track is already in “{{ addition.playlistName }}”. Add it again?
    </p>
    <p v-else>
      Adding these tracks to “{{ addition.playlistName }}” would create duplicates. Add all tracks anyway?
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

<template>
  <b-modal :visible="visible" :title="$t('newPlaylist')" no-footer @update:visible="updateVisible">
    <form @submit.prevent="confirm">
      <div class="mb-3">
        <label class="form-label" for="new-playlist-name">{{ $t('name') }}</label>
        <input
          id="new-playlist-name"
          v-model="name"
          class="form-control"
          type="text"
          :class="{'is-invalid': errorMessage}"
          autofocus
          @input="errorMessage = ''"
        >
        <div v-if="errorMessage" class="invalid-feedback">
          {{ errorMessage && $t(errorMessage) }}
        </div>
      </div>
      <div class="d-flex justify-content-end">
        <button type="submit" class="btn btn-primary app-modal-action" :disabled="creating">
          {{ creating ? $t('creating') : $t('create') }}
        </button>
      </div>
    </form>
  </b-modal>
</template>

<script lang="ts">
  import { defineComponent, ref, PropType } from 'vue'
  import { usePlaylistStore } from '@/library/playlist/store'
  import { Track } from '@/shared/api'
  import type { MessageKey } from '@/shared/i18n'

  export default defineComponent({
    props: {
      visible: { type: Boolean, required: true },
      tracks: { type: Array as PropType<Track[] | null>, default: null },
    },
    emits: ['update:visible'],
    setup(props, { emit }) {
      const name = ref('')
      const errorMessage = ref<MessageKey | ''>('')
      const creating = ref(false)
      const store = usePlaylistStore()
      function updateVisible(value: boolean) {
        if (!value) {
          name.value = ''
          errorMessage.value = ''
        }
        emit('update:visible', value)
      }

      async function confirm() {
        const playlistName = name.value.trim()
        if (creating.value) return
        if (!playlistName) {
          errorMessage.value = 'enterAPlaylistName'
          return
        }

        creating.value = true
        errorMessage.value = ''
        try {
          await store.create(playlistName, props.tracks?.map(item => item.id))
          updateVisible(false)
        } catch {
          errorMessage.value = 'couldNotCreateThePlaylistTryAgain'
        } finally {
          creating.value = false
        }
      }

      return { name, errorMessage, creating, updateVisible, confirm }
    },
  })
</script>

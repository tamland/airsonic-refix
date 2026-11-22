<template>
  <BModal v-model="modalVisible" modal-class="create-playlist-modal" centered no-footer>
    <template #header>
      <div class="playlist-modal-header">
        <h5 class="modal-title">
          New Playlist
        </h5>
        <button type="button" class="btn btn-transparent playlist-modal-close" aria-label="Close" @click="close">
          <Icon icon="x" />
        </button>
      </div>
    </template>
    <form @submit.prevent="confirm">
      <div class="mb-3">
        <label class="form-label" for="new-playlist-name">Name</label>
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
          {{ errorMessage }}
        </div>
      </div>
      <div class="d-flex justify-content-end">
        <button type="submit" class="btn btn-primary playlist-create-confirm" :disabled="creating">
          {{ creating ? 'Creating…' : 'Create' }}
        </button>
      </div>
    </form>
  </BModal>
</template>

<script lang="ts">
  import { computed, defineComponent, ref, PropType } from 'vue'
  import { BModal } from 'bootstrap-vue-next'
  import { usePlaylistStore } from '@/library/playlist/store'
  import { Track } from '@/shared/api'

  export default defineComponent({
    components: { BModal },
    props: {
      visible: { type: Boolean, required: true },
      tracks: { type: Array as PropType<Track[] | null>, default: null },
    },
    emits: ['update:visible'],
    setup(props, { emit }) {
      const name = ref('')
      const errorMessage = ref('')
      const creating = ref(false)
      const store = usePlaylistStore()
      const modalVisible = computed({
        get: () => props.visible,
        set: (value: boolean) => emit('update:visible', value),
      })

      function close() {
        name.value = ''
        errorMessage.value = ''
        modalVisible.value = false
      }

      async function confirm() {
        const playlistName = name.value.trim()
        if (creating.value) return
        if (!playlistName) {
          errorMessage.value = 'Enter a playlist name.'
          return
        }

        creating.value = true
        errorMessage.value = ''
        try {
          await store.create(playlistName, props.tracks?.map(item => item.id))
          close()
        } catch {
          errorMessage.value = 'Could not create the playlist. Try again.'
        } finally {
          creating.value = false
        }
      }

      return { modalVisible, name, errorMessage, creating, close, confirm }
    },
  })
</script>

<style>
  .playlist-modal-header { position: relative; display: flex; align-items: center; width: 100%; padding-right: 42px; }
  .playlist-modal-header .playlist-modal-close { position: absolute; top: 50%; right: 0; transform: translateY(-50%); }
  .playlist-create-confirm { border-radius: 999px !important; padding-inline: 1.25rem; }
  .playlist-modal-close { display: inline-flex; align-items: center; justify-content: center; width: 34px; height: 34px; padding: 0; border: 1px solid rgba(218, 227, 255, .13) !important; border-radius: 999px !important; background: linear-gradient(145deg, rgba(224, 232, 255, .13), rgba(184, 199, 238, .055)) !important; box-shadow: inset 0 1px 0 rgba(255,255,255,.09), 0 4px 12px rgba(4,9,24,.12); backdrop-filter: blur(12px) saturate(135%); }
  .playlist-modal-close:hover { border-color: rgba(224, 232, 255, .25) !important; color: #fff !important; }
</style>

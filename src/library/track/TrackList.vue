<template>
  <BaseTable>
    <BaseTableHead>
      <th v-if="!noArtist" class="text-start d-none d-lg-table-cell">
        Artist
      </th>
      <th v-if="!noAlbum" class="text-start d-none d-md-table-cell">
        Album
      </th>
      <th v-if="!noDuration" class="text-end d-none d-md-table-cell">
        Duration
      </th>
    </BaseTableHead>
    <tbody>
      <template v-for="(item, index) in tracks" :key="index">
        <tr v-if="discHeadings && (index === 0 || (item.discNumber ?? 1) !== (tracks[index - 1].discNumber ?? 1))" class="disc-heading">
          <th :colspan="columnCount" class="text-start pt-3">
            <h2 class="h5 mb-0">
              Disc {{ item.discNumber ?? 1 }}
            </h2>
          </th>
        </tr>
        <tr
          :class="{'active': item.id === playingTrackId}"
          :draggable="true" @dragstart="dragstart(item, $event)"
          @click="play(index)">
          <CellTrackNumber
            :active="item.id === playingTrackId && isPlaying"
            :value="item.track || index + 1"
          />
          <CellTitle :track="item" />
          <CellArtist v-if="!noArtist" :track="item" />
          <CellAlbum v-if="!noAlbum" :track="item" />
          <CellDuration v-if="!noDuration" :track="item" />
          <CellActions :track="item">
            <slot name="context-menu" :index="index" :item="item" />
          </CellActions>
        </tr>
      </template>
    </tbody>
  </BaseTable>
</template>
<script lang="ts">
  import { defineComponent, PropType } from 'vue'
  import CellDuration from '@/library/track/CellDuration.vue'
  import CellArtist from '@/library/track/CellArtist.vue'
  import CellAlbum from '@/library/track/CellAlbum.vue'
  import CellTrackNumber from '@/library/track/CellTrackNumber.vue'
  import CellActions from '@/library/track/CellActions.vue'
  import CellTitle from '@/library/track/CellTitle.vue'
  import BaseTable from '@/library/track/BaseTable.vue'
  import BaseTableHead from '@/library/track/BaseTableHead.vue'
  import { Track } from '@/shared/api'
  import { usePlayerStore } from '@/player/store'

  export default defineComponent({
    components: {
      BaseTableHead,
      BaseTable,
      CellTitle,
      CellActions,
      CellTrackNumber,
      CellAlbum,
      CellArtist,
      CellDuration,
    },
    props: {
      tracks: { type: Array as PropType<Track[]>, required: true },
      showDiscHeadings: { type: Boolean, default: false },
      noAlbum: { type: Boolean, default: false },
      noArtist: { type: Boolean, default: false },
      noDuration: { type: Boolean, default: false },
    },
    setup() {
      return {
        playerStore: usePlayerStore(),
      }
    },
    computed: {
      discHeadings(): boolean {
        return this.showDiscHeadings && new Set(this.tracks.map(track => track.discNumber ?? 1)).size > 1
      },
      columnCount(): number {
        return 3 + Number(!this.noArtist) + Number(!this.noAlbum) + Number(!this.noDuration)
      },
      isPlaying(): boolean {
        return this.playerStore.isPlaying
      },
      playingTrackId() {
        return this.playerStore.trackId
      },
    },
    methods: {
      play(index: number) {
        if (this.tracks[index].id === this.playingTrackId) {
          return this.playerStore.playPause()
        }
        return this.playerStore.playTrackList(this.tracks, index)
      },
      dragstart(item: any, event: any) {
        if (!item.isStream) {
          event.dataTransfer.setData('application/x-track-id', item.id)
        }
      },
    }
  })
</script>

<style scoped>
  .disc-heading {
    --bs-table-hover-bg: transparent;
    cursor: default;
  }
  .disc-heading th {
    width: auto;
    max-width: none;
  }
</style>

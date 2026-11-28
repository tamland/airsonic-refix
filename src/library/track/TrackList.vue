<template>
  <BaseTable>
    <BaseTableHead>
      <th v-if="!noArtist" scope="col" class="text-start d-none d-lg-table-cell">
        {{ $t('artist') }}
      </th>
      <th v-if="!noAlbum" scope="col" class="text-start d-none d-md-table-cell">
        {{ $t('album') }}
      </th>
      <th v-if="!noDuration" scope="col" class="text-end d-none d-md-table-cell">
        {{ $t('duration') }}
      </th>
      <th v-if="showFormat" scope="col" class="text-end">
        {{ $t('format') }}
      </th>
    </BaseTableHead>
    <tbody>
      <template v-for="(item, index) in tracks" :key="index">
        <tr v-if="discHeadings && (index === 0 || (item.discNumber ?? 1) !== (tracks[index - 1].discNumber ?? 1))" class="disc-heading">
          <th :colspan="columnCount" class="text-start pt-3">
            <h2 class="h5 mb-0">
              {{ $t('disc', { value: item.discNumber ?? 1 }) }}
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
          <CellTitle :track="item" :show-artwork="showArtwork" />
          <CellArtist v-if="!noArtist" :track="item" />
          <CellAlbum v-if="!noAlbum" :track="item" />
          <CellDuration v-if="!noDuration" :track="item" />
          <td v-if="showFormat" class="text-end">
            {{ trackFormat(item) }}
          </td>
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
      showArtwork: { type: Boolean, default: false },
      showFormat: { type: Boolean, default: false },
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
        return 3 + Number(!this.noArtist) + Number(!this.noAlbum) + Number(!this.noDuration) + Number(this.showFormat)
      },
      isPlaying(): boolean {
        return this.playerStore.isPlaying
      },
      playingTrackId() {
        return this.playerStore.trackId
      },
    },
    methods: {
      trackFormat(track: Track) {
        const format = track.suffix?.trim().replace(/^\./, '').toUpperCase()
        const bitrate = track.bitRate && track.bitRate > 0 ? this.$t('bitrate', { bitrate: track.bitRate }) : ''
        return [format, bitrate].filter(Boolean).join(' · ') || '—'
      },
      async play(index: number) {
        if (this.tracks[index].id === this.playingTrackId) {
          if (this.isPlaying) return this.playerStore.pause()
          await this.playerStore.resume()
        } else {
          await this.playerStore.playTrackList(this.tracks, index)
        }
        return this.$router.push({ name: 'queue' })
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

<template>
  <ContentLoader v-slot :loading="podcast == null">
    <template v-if="podcast">
      <PageBanner :title="podcast.name" eyebrow="PODCAST">
        <div class="d-flex flex-wrap align-items-start align-items-sm-center gap-3 mt-3">
          <img v-if="podcast.image" :src="podcast.image" alt="" class="podcast-artwork rounded">
          <div class="podcast-copy">
            <OverflowFade v-if="podcast.description">
              {{ podcast.description }}
            </OverflowFade>
            <div class="banner-actions text-nowrap" :class="{'mt-3': podcast.description}">
              <b-button variant="primary" class="me-2" :disabled="playableTracks.length === 0" @click="playNow">
                <Icon icon="play" /> Play
              </b-button>
              <b-button variant="transparent" class="me-2" :disabled="playableTracks.length === 0" title="Shuffle" @click="shuffleNow">
                <Icon icon="shuffle" />
              </b-button>
              <OverflowMenu variant="transparent">
                <DropdownItem icon="refresh" @click="loadPodcast">
                  Refresh episodes
                </DropdownItem>
                <DropdownItem icon="x" variant="danger" @click="deletePodcast">
                  Delete
                </DropdownItem>
              </OverflowMenu>
            </div>
          </div>
        </div>
      </PageBanner>

      <p v-if="downloadMessage" class="text-muted small" role="status">
        {{ downloadMessage }}
      </p>
      <BaseTable v-if="podcast.tracks.length > 0">
        <BaseTableHead>
          <th class="text-end d-none d-md-table-cell">
            Duration
          </th>
        </BaseTableHead>
        <tbody>
          <tr v-for="item in podcast.tracks" :key="item.episodeId"
              :class="{'active': !item.isUnavailable && item.id === playingTrackId, 'disabled': item.isUnavailable}"
              @click="playTrack(item)">
            <CellTrackNumber :active="!item.isUnavailable && item.id === playingTrackId && isPlaying" :value="item.track" />
            <CellTitle :track="item">
              {{ item.title }} <Icon v-if="item.playCount" icon="check" />
            </CellTitle>
            <CellDuration :track="item" />
            <CellActions :track="item">
              <template #download>
                <DropdownItem icon="download" :disabled="downloading.has(item.episodeId)" @click="downloadEpisode(item)">
                  Download to server
                </DropdownItem>
              </template>
            </CellActions>
          </tr>
        </tbody>
      </BaseTable>
      <EmptyIndicator v-else />
    </template>
  </ContentLoader>
</template>
<script lang="ts">
  import { defineComponent } from 'vue'
  import PageBanner from '@/shared/components/PageBanner.vue'
  import CellTrackNumber from '@/library/track/CellTrackNumber.vue'
  import CellActions from '@/library/track/CellActions.vue'
  import CellDuration from '@/library/track/CellDuration.vue'
  import CellTitle from '@/library/track/CellTitle.vue'
  import BaseTable from '@/library/track/BaseTable.vue'
  import BaseTableHead from '@/library/track/BaseTableHead.vue'
  import { Podcast, PodcastEpisode } from '@/shared/api'
  import OverflowFade from '@/shared/components/OverflowFade.vue'
  import { usePlayerStore } from '@/player/store'

  export default defineComponent({
    components: {
      PageBanner,
      BaseTableHead,
      BaseTable,
      CellTitle,
      CellDuration,
      CellActions,
      CellTrackNumber,
      OverflowFade,
    },
    props: {
      id: { type: String, required: true },
    },
    setup() {
      return {
        playerStore: usePlayerStore(),
      }
    },
    data() {
      return {
        podcast: null as Podcast | null,
        downloading: new Set<string>(),
        downloadMessage: '',
      }
    },
    computed: {
      isPlaying(): boolean {
        return this.playerStore.isPlaying
      },
      playingTrackId() {
        return this.playerStore.trackId
      },
      playableTracks(): PodcastEpisode[] {
        return this.podcast?.tracks.filter(track => !track.isUnavailable) ?? []
      }
    },
    async created() {
      await this.loadPodcast()
    },
    methods: {
      async loadPodcast() {
        this.podcast = await this.$api.getPodcast(this.id)
        this.downloadMessage = ''
      },
      async downloadEpisode(episode: PodcastEpisode) {
        if (this.downloading.has(episode.episodeId)) return
        this.downloading.add(episode.episodeId)
        try {
          await this.$api.downloadPodcastEpisode(episode.episodeId)
          this.downloadMessage = `Server download requested for ${episode.title}. Refresh episodes to check availability.`
        } finally {
          this.downloading.delete(episode.episodeId)
        }
      },
      async playNow() {
        return this.playerStore.playNow(this.playableTracks)
      },
      async shuffleNow() {
        return this.playerStore.shuffleNow(this.playableTracks)
      },
      async playTrack(track: PodcastEpisode) {
        if (track.isUnavailable) {
          return
        }
        if (track.id === this.playingTrackId) {
          return this.playerStore.playPause()
        }
        const index = this.playableTracks.findIndex(item => item.id === track.id)
        return this.playerStore.playTrackList(this.playableTracks, index)
      },
      async deletePodcast() {
        this.podcast = null
        await this.$api.deletePodcast(this.id)
        return this.$router.replace({ name: 'podcasts' })
      }
    }
  })
</script>
<style scoped>
  .podcast-artwork {
    width: clamp(5rem, 14vw, 10rem);
    aspect-ratio: 1;
    object-fit: cover;
  }

  .podcast-copy {
    flex: 1 1 16rem;
    min-width: 0;
    overflow-wrap: anywhere;
  }
</style>

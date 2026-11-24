<template>
  <ContentLoader v-slot :loading="podcast == null">
    <template v-if="podcast">
      <PageBanner class="artwork-banner" :title="podcast.name" :eyebrow="$t('podcast')">
        <div class="artwork-banner-content">
          <div v-if="podcast.image" class="artwork-banner-artwork">
            <img :src="podcast.image" alt="">
            <span class="artwork-banner-artwork-tint" />
          </div>
          <div class="artwork-banner-details artwork-banner-details-bottom text-break">
            <OverflowFade v-if="podcast.description">
              {{ podcast.description }}
            </OverflowFade>
            <div class="banner-actions text-nowrap">
              <b-button variant="primary" class="me-2" :disabled="playableTracks.length === 0" @click="playNow">
                <Icon icon="play" /> {{ $t('play') }}
              </b-button>
              <b-button variant="transparent" class="me-2" :disabled="playableTracks.length === 0" :title="$t('shuffle')" @click="shuffleNow">
                <Icon icon="shuffle" />
              </b-button>
              <OverflowMenu variant="transparent">
                <DropdownItem icon="refresh" @click="loadPodcast">
                  {{ $t('refreshEpisodes') }}
                </DropdownItem>
                <DropdownItem icon="x" variant="danger" @click="deletePodcast">
                  {{ $t('delete') }}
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
            {{ $t('duration') }}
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
                  {{ $t('downloadToServer') }}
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
        return this.$router.replace({ name: 'podcasts-default' })
      }
    }
  })
</script>
<style scoped src="@/shared/components/artwork-banner.css"></style>

<template>
  <div>
    <PageBanner class="podcast-banner" :title="$t('podcasts')" :eyebrow="$t('podcastLibrary')">
      <div class="podcast-banner-controls">
        <ul class="nav-underlined mb-0">
          <li>
            <router-link :to="{ name: 'podcasts', params: { sort: 'a-z' } }">
              {{ $t('aZ') }}
            </router-link>
          </li>
          <li>
            <router-link :to="{ name: 'podcasts', params: { sort: 'recently-updated' } }">
              {{ $t('recentlyUpdated') }}
            </router-link>
          </li>
        </ul>
        <div class="podcast-banner-actions">
          <b-button variant="transparent" class="me-2" :title="$t('addPodcast')" @click="showAddModal = true">
            <Icon icon="plus" />
          </b-button>
          <b-button icon="refresh" variant="transparent" @click="refresh()">
            <Icon icon="refresh" />
          </b-button>
        </div>
      </div>
    </PageBanner>
    <ContentLoader v-slot :loading="items === null">
      <Tiles v-if="items.length > 0" square>
        <Tile v-for="item in sortedItems" :key="item.id"
              :image="item.image"
              overlay-caption
              tint-artwork
              :to="{name: 'podcast', params: { id: item.id } }"
              :title="item.name">
          <template #text>
            {{ $tc('episodeCount', item.trackCount) }}
          </template>
        </Tile>
      </Tiles>
      <EmptyIndicator v-else-if="unsupported" :label="$t('notSupported')" />
      <EmptyIndicator v-else />
    </ContentLoader>

    <AddPodcastModal v-model:visible="showAddModal" @confirm="add" />
  </div>
</template>
<script lang="ts">
  import { defineComponent } from 'vue'
  import { orderBy } from 'lodash-es'
  import AddPodcastModal from '@/library/podcast/AddPodcastModal.vue'
  import PageBanner from '@/shared/components/PageBanner.vue'
  import { UnsupportedOperationError } from '@/shared/api'

  export default defineComponent({
    components: {
      AddPodcastModal,
      PageBanner,
    },
    props: {
      sort: { type: String, default: 'a-z' },
    },
    data() {
      return {
        items: null as null | any[],
        showAddModal: false,
        unsupported: false,
      }
    },
    computed: {
      sortedItems(): any[] {
        return this.sort === 'a-z'
          ? orderBy(this.items, 'name')
          : orderBy(this.items, 'updatedAt', 'desc')
      },
    },
    async created() {
      try {
        this.items = await this.$api.getPodcasts()
      } catch (err) {
        if (err instanceof UnsupportedOperationError) {
          this.items = []
          this.unsupported = true
          return
        }
        throw err
      }
    },
    methods: {
      async refresh() {
        await this.$api.refreshPodcasts()
        this.items = await this.$api.getPodcasts()
      },
      async add(url: string) {
        await this.$api.addPodcast(url)
        this.items = await this.$api.getPodcasts()
        // Backend doesn't always download metadata immediately. Wait and refresh again.
        await new Promise(resolve => setTimeout(resolve, 1000))
        this.items = await this.$api.getPodcasts()
      },
    }
  })
</script>
<style scoped>
  .podcast-banner :deep(.banner-copy) { width: 100%; }
  .podcast-banner-controls { display: flex; justify-content: space-between; align-items: center; gap: 16px; margin-top: 14px; }
  .podcast-banner-actions { display: flex; flex: none; align-items: center; }
  @media (max-width: 767px) {
    .podcast-banner-controls { flex-wrap: wrap; }
  }
</style>

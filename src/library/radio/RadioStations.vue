<template>
  <ContentLoader v-slot :loading="items === null">
    <PageBanner class="radio-banner" :title="$t('radio')" :eyebrow="$t('internetRadio')">
      <div v-if="items !== null && !unsupported" class="d-flex flex-wrap gap-2 mt-3">
        <BannerCountPill icon="radio" label="radioStationCount" :count="items.length" />
      </div>
      <div class="d-flex flex-wrap align-items-center justify-content-between gap-3 mt-3">
        <ul class="nav-underlined mb-0">
          <li>
            <router-link :to="{ name: 'radio' }">
              {{ $t('aZ') }}
            </router-link>
          </li>
        </ul>
        <div class="d-flex align-items-center gap-3 ms-auto">
          <LibraryViewToggle v-model="mainStore.radioListView" />
          <b-button variant="transparent" :title="$t('addRadioStation')" :aria-label="$t('addRadioStation')" :disabled="unsupported" @click="openAddModal">
            <Icon icon="plus" />
          </b-button>
        </div>
      </div>
    </PageBanner>

    <AlphabeticalSections
      v-if="stations.length"
      v-slot="{ items: group }"
      :items="stations"
      :label="$t('jumpToRadioStationsByName')"
      item-name="radio stations"
    >
      <Tiles class="radio-station-tiles" square :list-view="mainStore.radioListView">
        <Tile
          v-for="station in group"
          :key="station.id"
          :title="station.title"
          :text="station.description"
          overlay-caption
          @activate="playStation(station)"
        >
          <template #artwork>
            <span class="radio-station-artwork">
              <Icon icon="radio" aria-hidden="true" />
            </span>
          </template>
          <template #actions>
            <OverflowMenu>
              <DropdownItem icon="plus" @click="playerStore.setNextInQueue([station])">
                {{ $t('playNext') }}
              </DropdownItem>
              <DropdownItem icon="plus" @click="playerStore.addToQueue([station])">
                {{ $t('addToQueue') }}
              </DropdownItem>
              <DropdownItem icon="edit" @click="openEditModal(station)">
                {{ $t('edit') }}
              </DropdownItem>
              <hr class="dropdown-divider">
              <DropdownItem icon="x" variant="danger" @click="deleteRadioStation(station)">
                {{ $t('delete') }}
              </DropdownItem>
            </OverflowMenu>
          </template>
        </Tile>
      </Tiles>
    </AlphabeticalSections>
    <EmptyIndicator v-else-if="unsupported" :label="$t('notSupported')" />
    <EmptyIndicator v-else />

    <EditModal v-model:visible="modalVisible" :item="editItem" @confirm="saveRadioStation">
      <template #title="{ item }">
        {{ item?.id ? $t('editRadioStation') : $t('addRadioStation') }}
      </template>
      <template #default="{ item }">
        <div class="mb-3">
          <label class="form-label">{{ $t('name') }}</label>
          <input v-model="item.title" class="form-control" type="text">
        </div>
        <div class="mb-3">
          <label class="form-label">{{ $t('streamUrl') }}</label>
          <input v-model="item.url" class="form-control" type="text">
        </div>
        <div class="mb-3">
          <label class="form-label">{{ $t('homePageUrl') }}</label>
          <input v-model="item.description" class="form-control" type="text">
        </div>
      </template>
    </EditModal>
  </ContentLoader>
</template>
<script lang="ts">
  import { defineComponent } from 'vue'
  import { orderBy } from 'lodash-es'
  import { type RadioStation, type Track, UnsupportedOperationError } from '@/shared/api'
  import AlphabeticalSections from '@/library/AlphabeticalSections.vue'
  import LibraryViewToggle from '@/library/LibraryViewToggle.vue'
  import { usePlayerStore } from '@/player/store'
  import { useMainStore } from '@/shared/store'
  import PageBanner from '@/shared/components/PageBanner.vue'
  import BannerCountPill from '@/shared/components/BannerCountPill.vue'
  import ContentLoader from '@/shared/components/ContentLoader.vue'
  import EditModal from '@/shared/components/EditModal.vue'
  import OverflowMenu from '@/shared/components/OverflowMenu.vue'

  export default defineComponent({
    components: {
      AlphabeticalSections,
      BannerCountPill,
      PageBanner,
      ContentLoader,
      EditModal,
      LibraryViewToggle,
      OverflowMenu,
    },
    setup() {
      return { mainStore: useMainStore(), playerStore: usePlayerStore() }
    },
    data() {
      return {
        items: null as null | (Track & RadioStation)[],
        unsupported: false,
        modalVisible: false,
        editItem: {},
      }
    },
    computed: {
      stations() {
        return orderBy(this.items, station => station.title.toLowerCase())
          .map((station, index) => ({ ...station, name: station.title, track: index + 1 }))
      },
    },
    async created() {
      try {
        this.items = await this.$api.getRadioStations()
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
      async playStation(station: Track) {
        if (station.id === this.playerStore.trackId && this.playerStore.track?.url) {
          if (this.playerStore.isPlaying) return this.playerStore.pause()
          await this.playerStore.resume()
        } else {
          await this.playerStore.playTrackList(this.stations, this.stations.findIndex(item => item.id === station.id))
        }
        return this.$router.push({ name: 'queue' })
      },
      openAddModal() {
        this.editItem = {}
        this.modalVisible = true
      },
      openEditModal(item: Track) {
        this.editItem = item
        this.modalVisible = true
      },
      deleteRadioStation(item: Track) {
        this.$api.deleteRadioStation(item.id)
        this.items = this.items!.filter(x => x.id !== item.id)
      },
      async saveRadioStation(item: RadioStation) {
        this.editItem = {}
        if (item.id) {
          this.items = await this.$api.updateRadioStation(item)
        } else {
          this.items = await this.$api.addRadioStation(item.title, item.url, item.description)
        }
      },
    },
  })
</script>

<style scoped>
  .radio-banner :deep(.banner-copy) { width: 100%; }
  .radio-station-artwork {
    position: absolute;
    inset: 0;
    display: grid;
    place-items: center;
    color: var(--app-accent-soft);
  }
  .radio-station-tiles:not(.tiles-list) .radio-station-artwork {
    font-size: clamp(1.75rem, 5vw, 3rem);
  }
  .radio-station-tiles:not(.tiles-list) :deep(.tile-actions) {
    position: absolute;
    inset-block-start: .5rem;
    inset-inline-end: .5rem;
  }
  .radio-station-tiles :deep(.tile:has(.dropdown-menu.show)) {
    overflow: visible;
    z-index: 5;
  }
</style>

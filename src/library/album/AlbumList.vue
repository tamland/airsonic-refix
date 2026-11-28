<template>
  <TileCarousel
    :items="items"
    :allow-h-scroll="allowHScroll"
    :carousel="carousel"
    :loop="loop"
    :fill-empty-slots="fillEmptySlots"
    :list-view="listView"
    :position-key="positionKey"
    :previous-label="$t('previousAlbums')"
    :next-label="$t('moreAlbums')"
  >
    <template v-if="$slots['tile-heading']" #tile-heading="{item, index}">
      <slot name="tile-heading" :item="item" :index="index" />
    </template>
    <template #default="{item}">
      <Tile
        class="album-tile"
        overlay-caption
        tint-artwork
        :to="{name: 'album', params: { id: item.id } }"
        :title="item.name"
        :image="item.image"
        :draggable="!carousel && !allowHScroll" @dragstart="dragstart(item.id, $event)"
      >
        <template #text>
          <slot name="text" v-bind="item">
            <template v-if="!hideArtist">
              <template v-for="(artist, index) in item.artists" :key="artist.id || artist.name">
                <span v-if="index > 0">, </span>
                <span>
                  {{ artist.name }}
                </span>
              </template>
            </template>
          </slot>
        </template>
        <template #context-menu>
          <DropdownItem icon="play" @click="playNow(item.id)">
            {{ $t('play') }}
          </DropdownItem>
          <DropdownItem icon="plus" @click="playNext(item.id)">
            {{ $t('playNext') }}
          </DropdownItem>
          <DropdownItem icon="plus" @click="playLater(item.id)">
            {{ $t('addToQueue') }}
          </DropdownItem>
          <DropdownItem
            :icon="favourites[item.id] ? 'heart-fill' : 'heart'"
            @click="toggleFavourite(item.id)"
          >
            {{ $t('favourite') }}
          </DropdownItem>
        </template>
      </Tile>
    </template>
  </TileCarousel>
</template>
<script lang="ts">
  import { defineComponent } from 'vue'
  import { useFavouriteStore } from '@/library/favourite/store'
  import { usePlayerStore } from '@/player/store'

  import TileCarousel from '@/shared/components/TileCarousel.vue'

  export default defineComponent({
    components: { TileCarousel },
    props: {
      items: { type: Array, required: true },
      allowHScroll: { type: Boolean, default: false },
      carousel: { type: Boolean, default: false },
      loop: { type: Boolean, default: true },
      fillEmptySlots: { type: Boolean, default: false },
      listView: { type: Boolean, default: false },
      hideArtist: { type: Boolean, default: false },
      positionKey: { type: String, default: '' },
    },
    setup() {
      return {
        favouriteStore: useFavouriteStore(),
        playerStore: usePlayerStore(),
      }
    },
    computed: {
      favourites(): any {
        return this.favouriteStore.albums
      },
    },
    methods: {
      async playNow(id: string) {
        const album = await this.$api.getAlbumDetails(id)
        return this.playerStore.playTrackList(album.tracks!)
      },
      async playNext(id: string) {
        const album = await this.$api.getAlbumDetails(id)
        return this.playerStore.setNextInQueue(album.tracks!)
      },
      async playLater(id: string) {
        const album = await this.$api.getAlbumDetails(id)
        return this.playerStore.addToQueue(album.tracks!)
      },
      toggleFavourite(id: string) {
        return this.favouriteStore.toggle('album', id)
      },
      dragstart(id: string, event: any) {
        event.dataTransfer.setData('application/x-album-id', id)
      },
    }
  })
</script>

<template>
  <TileCarousel
    :items="items"
    :carousel="carousel"
    :fill-empty-slots="fillEmptySlots"
    :list-view="listView"
    :previous-label="$t('previous')"
    :next-label="$t('next')"
  >
    <template #default="{item}">
      <Tile
        :to="{name: 'artist', params: { id: item.id } }"
        :title="item.name"
        :image="item.image"
        overlay-caption
        tint-artwork
      >
        <template #text>
          {{ $tc('albumCount', item.albumCount) }}
        </template>
        <template #context-menu>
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
  import TileCarousel from '@/shared/components/TileCarousel.vue'
  import { useFavouriteStore } from '@/library/favourite/store'

  export default defineComponent({
    components: { TileCarousel },
    props: {
      items: { type: Array, required: true },
      carousel: { type: Boolean, default: false },
      fillEmptySlots: { type: Boolean, default: false },
      listView: { type: Boolean, default: false },
    },
    setup() {
      return {
        favouriteStore: useFavouriteStore(),
      }
    },
    computed: {
      favourites(): any {
        return this.favouriteStore.artists
      },
    },
    methods: {
      toggleFavourite(id: string) {
        return this.favouriteStore.toggle('artist', id)
      },
    }
  })
</script>

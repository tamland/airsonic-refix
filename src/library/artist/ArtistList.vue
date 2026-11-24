<template>
  <Tiles square :list-view="listView">
    <Tile
      v-for="item in items" :key="item.id"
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
  </Tiles>
</template>
<script lang="ts">
  import { defineComponent } from 'vue'
  import { useFavouriteStore } from '@/library/favourite/store'

  export default defineComponent({
    props: {
      items: { type: Array, required: true },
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

<template>
  <nav class="nav flex-column">
    <div class="sidebar-brand d-flex justify-content-between align-items-end">
      <Logo />
      <button class="btn btn-link btn-lg p-0 m-0 d-md-none" @click="store.hideMenu">
        <Icon icon="x" />
      </button>
    </div>

    <div class="sidebar-primary-nav">
      <router-link class="nav-link" :to="{name: 'home'}" exact>
        <Icon icon="home" /> Home
      </router-link>
      <router-link class="nav-link" :to="{name: 'queue'}">
        <Icon icon="song" /> Playing
      </router-link>
    </div>

    <div class="sidebar-library-nav">
      <router-link class="nav-link" :to="{name: 'albums-default'}">
        <Icon icon="album" /> Albums
      </router-link>

      <router-link class="nav-link" :to="{name: 'artists-default'}">
        <Icon icon="artist" /> Artists
      </router-link>

      <router-link class="nav-link" :to="{name: 'genres-default'}">
        <Icon icon="stack" /> Genres
      </router-link>

      <router-link class="nav-link" :to="{name: 'playlists-default'}">
        <Icon icon="playlist" /> Playlists
      </router-link>

      <router-link class="nav-link" :to="{name: 'favourites'}">
        <Icon icon="heart" /> Favourites
      </router-link>

      <router-link class="nav-link" :to="{name: 'radio'}">
        <Icon icon="radio" /> Radio
      </router-link>

      <router-link class="nav-link" :to="{name: 'podcasts-default'}">
        <Icon icon="podcast" /> Podcasts
      </router-link>

      <router-link class="nav-link" :to="{name: 'files'}">
        <Icon icon="files" /> Files
      </router-link>

      <PlaylistNav />
    </div>
  </nav>
</template>
<script lang="ts">
  import { defineComponent } from 'vue'
  import Logo from './Logo.vue'
  import PlaylistNav from '@/library/playlist/PlaylistNav.vue'
  import { useMainStore } from '@/shared/store'

  export default defineComponent({
    components: {
      Logo,
      PlaylistNav,
    },
    setup() {
      return {
        store: useMainStore(),
      }
    },
  })
</script>

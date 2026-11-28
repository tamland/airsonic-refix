<template>
  <nav class="nav flex-column flex-nowrap h-100">
    <div class="sidebar-brand d-flex justify-content-between align-items-end">
      <Logo />
      <button class="btn btn-link btn-lg p-0 m-0 d-md-none" @click="store.hideMenu">
        <Icon icon="x" />
      </button>
    </div>

    <div class="sidebar-primary-nav">
      <router-link class="nav-link" :to="{name: 'home'}" exact>
        <Icon icon="home" /> {{ $t('home') }}
      </router-link>
      <router-link class="nav-link" :to="{name: 'queue'}">
        <Icon icon="song" /> {{ $t('playing') }}
      </router-link>
    </div>

    <div class="sidebar-library-nav overflow-auto mb-auto">
      <router-link class="nav-link" :to="{name: 'albums-default'}">
        <Icon icon="album" /> {{ $t('albums') }}
      </router-link>

      <router-link class="nav-link" :to="{name: 'artists-default'}">
        <Icon icon="artist" /> {{ $t('artists') }}
      </router-link>

      <router-link class="nav-link" :to="{name: 'genres-default'}">
        <Icon icon="stack" /> {{ $t('genres') }}
      </router-link>

      <router-link class="nav-link" :to="{name: 'playlists-default'}">
        <Icon icon="playlist" /> {{ $t('playlists') }}
      </router-link>

      <router-link class="nav-link" :to="{name: 'favourites'}">
        <Icon icon="heart" /> {{ $t('favourites') }}
      </router-link>

      <router-link class="nav-link" :to="{name: 'radio'}">
        <Icon icon="radio" /> {{ $t('radio') }}
      </router-link>

      <router-link class="nav-link" :to="{name: 'podcasts-default'}">
        <Icon icon="podcast" /> {{ $t('podcasts') }}
      </router-link>

      <router-link class="nav-link" :to="{name: 'files'}">
        <Icon icon="files" /> {{ $t('files') }}
      </router-link>

      <PlaylistNav />
    </div>
    <router-link class="nav-link flex-shrink-0 mt-2" :to="{name: 'admin'}">
      <Icon icon="settings" /> {{ $t('settings') }}
    </router-link>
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

import { createRouter, createWebHistory } from 'vue-router'
import Login from '@/auth/Login.vue'
import Queue from '@/player/Queue.vue'
import Discover from '@/discover/Discover.vue'
import ArtistDetails from '@/library/artist/ArtistDetails.vue'
import ArtistLibrary from '@/library/artist/ArtistLibrary.vue'
import AlbumDetails from '@/library/album/AlbumDetails.vue'
import AlbumLibrary from '@/library/album/AlbumLibrary.vue'
import GenreDetails from '@/library/genre/GenreDetails.vue'
import GenreLibrary from '@/library/genre/GenreLibrary.vue'
import Favourites from '@/library/favourite/Favourites.vue'
import RadioStations from '@/library/radio/RadioStations.vue'
import PodcastDetails from '@/library/podcast/PodcastDetails.vue'
import PodcastLibrary from '@/library/podcast/PodcastLibrary.vue'
import Playlist from '@/library/playlist/Playlist.vue'
import PlaylistLibrary from '@/library/playlist/PlaylistLibrary.vue'
import SearchResult from '@/library/search/SearchResult.vue'
import { AuthService } from '@/auth/service'
import ArtistTracks from '@/library/artist/ArtistTracks.vue'
import Files from '@/library/file/Files.vue'

export function setupRouter(auth: AuthService) {
  const router = createRouter({
    history: createWebHistory(import.meta.env.BASE_URL),
    linkExactActiveClass: 'active',
    routes: [
      {
        name: 'admin',
        path: '/admin',
        component: () => import('@/app/Admin.vue'),
      },
      {
        path: '/',
        name: 'home',
        component: Discover
      },
      {
        name: 'login',
        path: '/login',
        component: Login,
        props: (route) => ({
          returnTo: route.query.returnTo,
        }),
        meta: {
          layout: 'fullscreen'
        }
      },
      {
        name: 'queue',
        path: '/queue',
        component: Queue,
      },
      {
        name: 'albums-default',
        path: '/albums',
        redirect: { name: 'albums', params: { sort: 'a-z' } },
      },
      {
        name: 'albums',
        path: '/albums/:sort',
        component: AlbumLibrary,
        props: true
      },
      {
        name: 'album',
        path: '/albums/id/:id',
        component: AlbumDetails,
        props: true,
      },
      {
        name: 'track',
        path: '/tracks/id/:id',
        component: () => import('@/library/track/TrackDetails.vue'),
        props: true,
      },
      {
        name: 'artists-default',
        path: '/artists',
        redirect: { name: 'artists', params: { sort: 'a-z' } },
      },
      {
        name: 'artists',
        path: '/artists/:sort',
        component: ArtistLibrary,
        props: true,
      },
      {
        name: 'artist',
        path: '/artists/id/:id',
        component: ArtistDetails,
        props: true,
      },
      {
        name: 'artist-tracks',
        path: '/artists/id/:id/tracks',
        component: ArtistTracks,
        props: true,
      },
      {
        name: 'genres-default',
        path: '/genres',
        redirect: { name: 'genres', params: { sort: 'a-z' } },
      },
      {
        name: 'genres',
        path: '/genres/:sort',
        component: GenreLibrary,
        props: true,
      },
      {
        name: 'genre',
        path: '/genres/id/:id/:section?',
        component: GenreDetails,
        props: true,
      },
      {
        name: 'favourites',
        path: '/favourites/:section?',
        component: Favourites,
        props: true,
      },
      {
        name: 'radio',
        path: '/radio',
        component: RadioStations,
      },
      {
        name: 'podcasts-default',
        path: '/podcasts',
        redirect: { name: 'podcasts', params: { sort: 'a-z' } },
      },
      {
        name: 'podcasts',
        path: '/podcasts/:sort',
        component: PodcastLibrary,
        props: true,
      },
      {
        name: 'podcast',
        path: '/podcasts/id/:id',
        component: PodcastDetails,
        props: true,
      },
      {
        name: 'files',
        path: '/files/:path(.*)*',
        component: Files,
        props: (route) => ({
          path: Array.isArray(route.params.path) ? route.params.path.join('/') : route.params.path ?? '',
        }),
      },
      {
        name: 'playlists-default',
        path: '/playlists',
        redirect: { name: 'playlists', params: { sort: 'a-z' } },
      },
      {
        name: 'playlists',
        path: '/playlists/:sort',
        component: PlaylistLibrary,
        props: true,
      },
      {
        name: 'playlist',
        path: '/playlist/:id',
        component: Playlist,
        props: true,
      },
      {
        name: 'search',
        path: '/search/:type?',
        component: SearchResult,
        props: (route) => ({
          ...route.params,
          ...route.query,
          sort: route.params.type === 'artist' && route.query.sort === 'most-albums' ? 'most-albums' : 'a-z',
        })
      },
    ],
    scrollBehavior(to, from, savedPosition) {
      return savedPosition || { left: 0, top: 0 }
    },
  })

  router.beforeEach((to) => {
    if (to.name !== 'login' && !auth.isAuthenticated()) {
      return { name: 'login', query: { returnTo: to.fullPath } }
    }
    return true
  })

  return router
}

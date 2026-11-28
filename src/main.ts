import '@fontsource/inter/400.css'
import '@fontsource/inter/500.css'
import '@fontsource/inter/600.css'
import '@fontsource/inter/600-italic.css'
import '@fontsource/inter/700.css'
import 'bootstrap-vue-next/dist/bootstrap-vue-next.css'
import '@/style/main.scss'
import { createApp, markRaw, watch } from 'vue'
import AppComponent from '@/app/App.vue'
import { components } from '@/shared/components'
import { setupRouter } from '@/shared/router'
import { useMainStore } from '@/shared/store'
import { preferenceStorageError } from '@/shared/preferences'
import { installI18n } from '@/shared/i18n'
import { API } from '@/shared/api'
import { createAuth } from '@/auth/service'
import { setupAudio, usePlayerStore } from './player/store'
import { createApi } from '@/shared'
import { createPinia } from 'pinia'
import { useFavouriteStore } from '@/library/favourite/store'
import { usePlaylistStore } from '@/library/playlist/store'
import { BApp } from 'bootstrap-vue-next'

declare module 'vue' {
  interface ComponentCustomProperties {
    $api: API
  }
}

declare module 'pinia' {
  export interface PiniaCustomProperties {
    api: API;
  }
}

const auth = createAuth()
const api = createApi(auth)
const router = setupRouter(auth)

const pinia = createPinia()
  .use(({ store }) => {
    store.api = markRaw(api)
  })

const app = createApp(AppComponent)
installI18n(app)
app.use(pinia)
app.use(auth)
app.use(api)

const mainStore = useMainStore(pinia)
const playerStore = usePlayerStore(pinia)

app.config.errorHandler = (err) => {
  // eslint-disable-next-line
  console.error(err)
  mainStore.setError(err instanceof Error ? err : new Error(String(err)))
}

watch(preferenceStorageError, error => {
  if (error && mainStore.isLoggedIn) mainStore.setError(error)
})

watch(
  () => mainStore.isLoggedIn,
  async(value) => {
    if (!value) return

    playerStore.$reset()
    setupAudio(playerStore, mainStore, api)

    await Promise.all([
      useFavouriteStore().load(),
      usePlaylistStore().load(),
      playerStore.loadQueue().catch((error: unknown) => {
        mainStore.setError(error instanceof Error ? error : new Error(String(error)))
      }),
    ])
  })

router.beforeEach((to, from, next) => {
  mainStore.clearErrors()
  if (from.name === 'login' && to.name !== 'login' && preferenceStorageError.value) {
    mainStore.setError(preferenceStorageError.value)
  }
  next()
})

app.use(router)

Object.entries(components).forEach(([key, value]) => {
  app.component(key, value as any)
})
app.component('BApp', BApp)

app.mount('#app')

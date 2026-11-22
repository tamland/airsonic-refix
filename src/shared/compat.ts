import type { App as VueApp } from 'vue'

export type App = VueApp

export interface Plugin {
  install: (app: App) => void
}

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { fileURLToPath, URL } from 'node:url'
import autoprefixer from 'autoprefixer'
import checker from 'vite-plugin-checker'
import bundleAnalyzer from 'rollup-plugin-bundle-analyzer'

function preferencesServer() {
  async function configure(server) {
    if (!process.env.SERVER_URL) return
    const { createPreferencesHandler } = await import('./server/preferences.mjs')
    server.middlewares.use(createPreferencesHandler({
      serverUrl: process.env.SERVER_URL,
      databasePath: process.env.PREFERENCES_DB ?? '.data/preferences.sqlite',
    }))
    server.middlewares.use('/env.js', (_request, response) => {
      response.setHeader('Content-Type', 'application/javascript')
      response.setHeader('Cache-Control', 'no-store')
      response.end(`window.env = ${JSON.stringify({ SERVER_URL: process.env.SERVER_URL, LOCALE: process.env.LOCALE })}`)
    })
  }
  return { name: 'preferences-server', configureServer: configure, configurePreviewServer: configure }
}

export default defineConfig({
  base: '/',
  plugins: [
    preferencesServer(),
    vue(),
    checker({
      vueTsc: true,
      eslint: {
        lintCommand: 'eslint . --ext .vue,.ts,.js --ignore-path .gitignore',
      },
      overlay: {
        initialIsOpen: 'error',
      }
    }),
    bundleAnalyzer({
      analyzerMode: 'static',
      reportFilename: 'report.html'
    }),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url))
    }
  },
  css: {
    preprocessorOptions: {
      scss: {
        silenceDeprecations: ['mixed-decls', 'color-functions', 'global-builtin', 'import', 'if-function']
      }
    },
    postcss: {
      plugins: [
        autoprefixer()
      ]
    }
  }
})

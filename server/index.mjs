import { createServer } from 'node:http'
import { createPreferencesHandler } from './preferences.mjs'

const handle = createPreferencesHandler({
  serverUrl: process.env.SERVER_URL,
  databasePath: process.env.PREFERENCES_DB ?? '/data/preferences.sqlite',
})

createServer((request, response) => {
  handle(request, response, () => {
    response.writeHead(404).end()
  })
}).listen(8090, '127.0.0.1')

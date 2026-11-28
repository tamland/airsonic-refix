# Airsonic (refix) UI

[![Build](https://img.shields.io/github/actions/workflow/status/tamland/airsonic-refix/ci.yml?style=flat-square)](https://github.com/tamland/airsonic-refix/actions)
[![Docker Pulls](https://img.shields.io/docker/pulls/tamland/airsonic-refix?branch=master&style=flat-square)](https://hub.docker.com/r/tamland/airsonic-refix)

Modern responsive web frontend for [airsonic-advanced](https://github.com/airsonic-advanced/airsonic-advanced), [navidrome](https://github.com/navidrome/navidrome),
[gonic](https://github.com/sentriz/gonic) and other [subsonic](https://github.com/topics/subsonic) compatible music servers.

## Features
- Responsive UI for desktop and mobile
- Browse library for albums, artist, genres
- Playback with persistent queue, repeat & shuffle
- MediaSession integration
- View, create, and edit playlists with drag and drop
- Built-in 'random' playlist
- Search
- Favourites
- Internet radio
- Podcasts

## [Live demo](https://airsonic-refix.netlify.app)

Enter the URL and credentials for your subsonic compatible server, or use one of the following public demo servers:

**Subsonic**  
  Server: `https://airsonic-refix.netlify.app/api`  
  Username: `guest4`, `guest5`, `guest6` etc.  
  Password:`guest`

**Navidrome**  
  Server: `https://demo.navidrome.org`  
  Username: `demo`  
  Password:`demo`


**Note**: if the server is using http only you must allow mixed content in your browser otherwise login will not work.

## Per-user preferences

With `SERVER_URL` configured, Airsonic (refix) stores appearance, language, library views and sort order, and player preferences in a server-side SQLite database. Users get their saved preferences when they sign in on another device using the same deployment. The deployment imports existing browser preferences when their owner next signs in and keeps any preference values already on the server.

Static-only deployments use preferences for the current page session. With server-side storage enabled, the login-screen language can initialize the account preference at sign-in.

## Screenshots

![Screenshot](screenshots/album.png)

![Screenshot](screenshots/album-list.png)

![Screenshot](screenshots/artist.png)

![Screenshot](screenshots/artist-list.png)

## Install

### Docker

```
$ docker run -d -p 8080:80 -e SERVER_URL=https://music.example.com \
  -v refix-data:/data tamland/airsonic-refix:latest
```

You can now access the application at http://localhost:8080/. The container runs as the non-root `nginx` user and listens on port `80` inside the container.

Environment variables:
- `SERVER_URL` (optional) sets the Subsonic backend URL and enables server-side preferences. The URL must be reachable from the browser and the container.
- `PREFERENCES_DB` (optional) sets the SQLite path. It defaults to `/data/preferences.sqlite`. Mount a volume at `/data` to retain preferences across container replacements.
- `LOCALE` (optional) sets the default UI language. Use a supported locale code such as `nl`, `pt-PT`, `zh-Hans` (Simplified Chinese), or `zh-Hant` (Traditional Chinese). A saved language choice takes precedence. An unset or unsupported value falls back to the browser's preferences, then English.

For example, start the container with Dutch as the default language.

```sh
docker run -d -p 8080:80 -e LOCALE=nl tamland/airsonic-refix:latest
```


### Pre-built bundle

Pre-built bundles can be found in [Releases](https://github.com/tamland/airsonic-refix/releases). Download/extract artifact and serve with any web server such as nginx or apache.

### Build from source

```
$ pnpm install
$ pnpm build
```

Bundle can be found in the `dist` folder.

Build docker image:

```
$ docker build -f docker/Dockerfile .
```

## Develop

```
$ pnpm install
$ pnpm dev
```

To enable SQLite during development or local preview, set `SERVER_URL` in the process environment before running Vite with Node.js 24 or newer. The development default database path is `.data/preferences.sqlite`.

### Translations

Choose a language on the login screen or in Settings. Without a saved choice or a configured deployment locale, the app uses the first supported language in the browser's preferences and falls back to English.

The language menu includes Afrikaans, all 24 official EU languages, and both Simplified and Traditional Chinese. Each catalog covers the full interface.

To add a language, copy [the English catalog](src/shared/locales/en.json) into a new locale file and register it in [the locale setup](src/shared/i18n.ts). Keep the message keys and named placeholders, such as `{count}`. Plural messages use the categories from `Intl.PluralRules` and require an `other` form. Missing messages fall back to English.

## OpenSubsonic support


- HTTP form POST extension
- Multiple artists/genres

## License

Licensed under the [AGPLv3](LICENSE) license.

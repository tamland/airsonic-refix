# Airsonic (refix)

[![Upstream build](https://img.shields.io/github/actions/workflow/status/tamland/airsonic-refix/ci.yml?style=flat-square)](https://github.com/tamland/airsonic-refix/actions)
[![Docker Pulls](https://img.shields.io/docker/pulls/tamland/airsonic-refix?branch=master&style=flat-square)](https://hub.docker.com/r/tamland/airsonic-refix)

This fork of [tamland’s Airsonic (refix)](https://github.com/tamland/airsonic-refix) completely redesigns the desktop and mobile interface, including Home, library browsing, playback, and Settings. It also implements most of the feature requests still open upstream and fixes many of the bugs reported there.

The fork migrates from Vue 2.7 to Vue 3.5 and from Vue Router 3 to Vue Router 4. It also adopts BootstrapVueNext, Vite 8, TypeScript 6, and pnpm.

Browse your library, build playlists, and listen on [Airsonic Advanced](https://github.com/airsonic-advanced/airsonic-advanced), [Navidrome](https://github.com/navidrome/navidrome), [Gonic](https://github.com/sentriz/gonic), and other Subsonic-compatible music servers.

On Home, **Listening Now** shows who else is listening on your server and what they're playing.

![Home with Newest Albums and Recently Played carousels](screenshots/home-discover.png)

**Home.** Browse new arrivals and recently played albums in artwork carousels. Use **See All** to open the full collection.

## Features

### Discover and browse

- Find new arrivals, recently played and most-played albums, random picks, and genres on Home.
- Browse albums, artists, genres, and playlists in grid or list view. Jump to a letter in the album, artist, and genre indexes, and open links to specific library sort views.
- Explore artist discographies grouped by release type and year, find similar artists, and browse album track lists grouped by disc with audio format information.
- Search for artists, albums, and tracks, save favourites, or navigate the folder tree. Link directly to a directory and play or queue music from the file browser.
- Browse genre and playlist tiles with mosaics made from library artwork.

### Listen and organise

- Reorder the persistent queue by dragging tracks, play a selection next or add it to the queue, and use shuffle, repeat, or the built-in random playlist.
- Seek with the waveform timeline when the audio can be analysed. Use Space to play or pause, and control playback through Media Session on supported browsers.
- Use track or album ReplayGain when the server supplies the metadata, and report playback to the server through scrobbling.
- Create and edit playlists, drag tracks to reorder them, and confirm before adding a duplicate.
- Listen to internet radio, or play and download podcast episodes where supported by your server.
- See what other users on your server are playing in **Listening Now** on Home. Browse albums they played in the past hour and get a notification when someone starts a new track. Turn off listening activity and notifications in **Settings > Playback**.

### Personalise and manage

- Set the accent, background, and text colours, adjust the artwork tint, and toggle the banner glow. Hover over tinted artwork to see its original colours.
- Choose the interface language at sign-in or in Settings. The app supports Afrikaans, all 24 official EU languages, and Simplified and Traditional Chinese.
- See your server account avatar where available. Open the server interface or start a media scan from Settings. Administrators can view and create accounts on servers that support user management.
- Sync appearance, language, library views and sort order, and player preferences across devices with server-side storage enabled.

## Screenshots

| Albums | Album details |
| --- | --- |
| ![Album library with its sort controls and alphabetical index](screenshots/album-list.png) | ![Album details with artwork, metadata, and tracks](screenshots/album.png) |
| Sort by recent activity or play count, switch between grid and list views, or jump straight to a letter in the A-Z index. | The artwork banner puts play and shuffle beside album metadata. The track table shows duration and audio format at a glance. |

| Artists | Artist details |
| --- | --- |
| ![Artist library with alphabetical navigation](screenshots/artist-list.png) | ![Artist page with its discography](screenshots/artist.png) |
| Artwork and album counts make artists easier to scan. Use the letter index or sort by album count. | The artist profile brings the biography, genre tags, and playback controls together, with top tracks and a discography grouped by year below. |

| Genres | Settings |
| --- | --- |
| ![Genre library with artwork mosaics](screenshots/genre-list.png) | ![Settings showing appearance controls](screenshots/settings.png) |
| Cover-art mosaics preview each genre, with album and track counts on the tiles. | A section menu keeps Appearance, Language, Playback, and Server settings easy to find. Appearance groups colour controls, artwork tint, and banner glow. |

## Live demo

Open the [live demo](https://airsonic-refix.netlify.app) and enter your server URL and credentials, or use one of these public demo accounts.

| Server | URL | Username | Password |
| --- | --- | --- | --- |
| Subsonic | `https://airsonic-refix.netlify.app/api` | `guest4`, `guest5`, `guest6`, etc. | `guest` |
| Navidrome | `https://demo.navidrome.org` | `demo` | `demo` |

If you connect to an HTTP-only server from the HTTPS demo, your browser must allow mixed content for the connection.

## Install

### Docker

```sh
docker run -d -p 8080:80 -e SERVER_URL=https://music.example.com \
  -v refix-data:/data tamland/airsonic-refix:latest
```

Open [localhost:8080](http://localhost:8080). The container runs as the non-root `nginx` user and listens on port `80` inside the container.

| Variable | Purpose |
| --- | --- |
| `SERVER_URL` | Sets the Subsonic backend URL and enables server-side preferences. The URL must be reachable from both the browser and the container. |
| `PREFERENCES_DB` | Sets the SQLite database path. Defaults to `/data/preferences.sqlite`. Mount a volume at `/data` to retain the default database across container replacements. |
| `LOCALE` | Sets the default UI language, for example `nl`, `pt-PT`, `zh-Hans`, or `zh-Hant`. A saved language choice takes precedence. An unset or unsupported value falls back to the browser’s preferred languages, then English. |

All three variables are optional.

### Per-user preferences

With `SERVER_URL` configured, the deployment saves preferences for each user in SQLite and loads them when that user signs in on another device using the same deployment. On the first sign-in with existing browser preferences, the deployment imports them and keeps any values already saved on the server. A language chosen on the login screen can initialise the account’s language preference.

Static-only deployments keep preferences for the current page session.

### Pre-built bundle

Download and extract a bundle from [Releases](https://github.com/tamland/airsonic-refix/releases), then serve it with a web server such as nginx or Apache.

### Build from source

```sh
pnpm install
pnpm build
```

The build produces the static bundle in `dist`. To package that bundle as a Docker image, run the following command after the build.

```sh
docker build -f docker/Dockerfile -t airsonic-refix .
```

## Develop

```sh
pnpm install
pnpm dev
```

To enable SQLite during development or local preview, set `SERVER_URL` before running Vite with Node.js 24 or newer. The development database defaults to `.data/preferences.sqlite`.

### Translations

To add a language, copy the [English catalog](src/shared/locales/en.json) into a new locale file and register it in the [locale setup](src/shared/i18n.ts). Keep the message keys and named placeholders such as `{count}`. Plural messages use the categories from `Intl.PluralRules` and require an `other` form. Missing messages fall back to English.

## OpenSubsonic support

- HTTP form POST extension
- Multiple artists and genres per item

## License

Licensed under the [AGPLv3](LICENSE).

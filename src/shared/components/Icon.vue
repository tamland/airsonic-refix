<template>
  <!-- eslint-disable vue/no-v-html -->
  <svg
    xmlns="http://www.w3.org/2000/svg"
    role="img"
    focusable="false"
    aria-hidden="true"
    width="1em"
    height="1em"
    fill="currentColor"
    preserveAspectRatio="xMidYMid meet"
    viewBox="0 0 16 16"
    class="bi icon"
    v-bind="$attrs"
    v-html="path"
  />
</template>
<script lang="ts">
  import { defineComponent } from 'vue'
  import iconArrowUpDown from '@iconify-icons/bi/arrow-up-down'
  import iconCheck from '@iconify-icons/bi/check'
  import iconChevronRight from '@iconify-icons/bi/chevron-compact-right'
  import iconDiscover from '@iconify-icons/bi/card-text'
  import iconDownload from '@iconify-icons/bi/download'
  import iconEdit from '@iconify-icons/bi/pencil-square'
  import iconEye from '@iconify-icons/bi/eye'
  import iconEyeSlash from '@iconify-icons/bi/eye-slash'
  import iconFiles from '@iconify-icons/bi/files'
  import iconFileEarmarkMusic from '@iconify-icons/bi/file-earmark-music'
  import iconFileMusic from '@iconify-icons/bi/file-music'
  import iconFileZip from '@iconify-icons/bi/file-zip'
  import iconFiletypeMp3 from '@iconify-icons/bi/filetype-mp3'
  import iconFiletypeWav from '@iconify-icons/bi/filetype-wav'
  import iconFolder from '@iconify-icons/bi/folder'
  import iconHeart from '@iconify-icons/bi/heart'
  import iconHeadphones from '@iconify-icons/bi/headphones'
  import iconHeartFill from '@iconify-icons/bi/heart-fill'
  import iconHome from '@iconify-icons/bi/house-door-fill'
  import iconSearch from '@iconify-icons/bi/search'
  import iconAlbum from '@iconify-icons/bi/disc-fill'
  import iconArtist from '@iconify-icons/bi/person-fill'
  import iconSong from '@iconify-icons/bi/music-note-beamed'
  import iconSettings from '@iconify-icons/bi/gear-fill'
  import iconDisplay from '@iconify-icons/bi/display'
  import iconServer from '@iconify-icons/bi/hdd-rack'
  import iconTranslate from '@iconify-icons/bi/translate'
  import iconLibrary from '@iconify-icons/bi/collection'
  import iconLink from '@iconify-icons/bi/box-arrow-up-right'
  import iconList from '@iconify-icons/bi/list-ul'
  import iconMute from '@iconify-icons/bi/volume-mute-fill'
  import iconNav from '@iconify-icons/bi/list'
  import iconPause from '@iconify-icons/bi/pause-fill'
  import iconPlay from '@iconify-icons/bi/play-fill'
  import iconPlaylist from '@iconify-icons/bi/music-note-list'
  import iconPlus from '@iconify-icons/bi/plus'
  import iconPodcast from '@iconify-icons/bi/rss'
  import iconRadio from '@iconify-icons/bi/broadcast'
  import iconRefresh from '@iconify-icons/bi/arrow-counterclockwise'
  import iconRepeat from '@iconify-icons/bi/arrow-repeat'
  import iconShuffle from '@iconify-icons/bi/shuffle'
  import iconSkipEnd from '@iconify-icons/bi/skip-end-fill'
  import iconSkipStart from '@iconify-icons/bi/skip-start-fill'
  import iconSoundwave from '@iconify-icons/bi/soundwave'
  import iconStack from '@iconify-icons/bi/stack'
  import iconThreeDotsVertical from '@iconify-icons/bi/three-dots-vertical'
  import iconVolume from '@iconify-icons/bi/volume-up-fill'
  import iconX from '@iconify-icons/bi/x'

  const icons = {
    'arrow-up-down': iconArrowUpDown.body,
    airplay: '<path d="M2 1.5h12a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2h-1.5V11H14a.5.5 0 0 0 .5-.5v-7A.5.5 0 0 0 14 3H2a.5.5 0 0 0-.5.5v7a.5.5 0 0 0 .5.5h1.5v1.5H2a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2Z"/><path d="m8 9 5 5.5H3L8 9Z"/>',
    check: iconCheck.body,
    'chevron-right': iconChevronRight.body,
    discover: iconDiscover.body,
    download: iconDownload.body,
    edit: iconEdit.body,
    eye: iconEye.body,
    'eye-slash': iconEyeSlash.body,
    files: iconFiles.body,
    'file-earmark-music': iconFileEarmarkMusic.body,
    'file-music': iconFileMusic.body,
    'file-zip': iconFileZip.body,
    'filetype-mp3': iconFiletypeMp3.body,
    'filetype-wav': iconFiletypeWav.body,
    folder: iconFolder.body,
    heart: iconHeart.body,
    headphones: iconHeadphones.body,
    'heart-fill': iconHeartFill.body,
    home: iconHome.body,
    search: iconSearch.body,
    album: iconAlbum.body,
    artist: iconArtist.body,
    song: iconSong.body,
    settings: iconSettings.body,
    display: iconDisplay.body,
    server: iconServer.body,
    translate: iconTranslate.body,
    library: iconLibrary.body,
    link: iconLink.body,
    list: iconList.body,
    mute: iconMute.body,
    nav: iconNav.body,
    pause: iconPause.body,
    person: iconArtist.body,
    play: iconPlay.body,
    playlist: iconPlaylist.body,
    plus: iconPlus.body,
    podcast: iconPodcast.body,
    radio: iconRadio.body,
    refresh: iconRefresh.body,
    repeat: iconRepeat.body,
    shuffle: iconShuffle.body,
    'skip-end': iconSkipEnd.body,
    'skip-start': iconSkipStart.body,
    soundwave: iconSoundwave.body,
    stack: iconStack.body,
    'three-dots-vertical': iconThreeDotsVertical.body,
    volume: iconVolume.body,
    x: iconX.body,
  } as {[key: string]: string}

  export default defineComponent({
    props: {
      icon: { type: String, required: true }
    },
    computed: {
      path(): string {
        if (this.icon in icons) {
          return icons[this.icon]
        }
        console.warn(`Unknown icon '${this.icon}'`)
        return ''
      }
    }
  })
</script>
<style>
  .btn .icon.bi,
  .dropdown-item .icon.bi,
  .dropdown-toggle .icon.bi,
  .input-group-text .icon.bi,
  .nav-link .icon.bi {
    font-size: 125%;
    vertical-align: text-bottom;
    pointer-events: none;
  }
</style>

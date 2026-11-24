import { locale } from '@/shared/i18n'

const audioFormatIcons = new Map([
  ['mp3', 'filetype-mp3'],
  ['opus', 'headphones'],
  ['flac', 'album'],
  ['ape', 'file-zip'],
  ['m4a', 'file-music'],
  ['wav', 'filetype-wav'],
  ['ogg', 'soundwave'],
])

export function audioFormatIcon(suffix: string) {
  return audioFormatIcons.get(suffix) ?? 'file-earmark-music'
}

export function formatAddedDate(value?: string) {
  if (!value) return ''
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleDateString(locale.value, { dateStyle: 'medium' })
}

import { computed, ref, watchEffect } from 'vue'
import type { App } from 'vue'
import { config } from './config'
import af from './locales/af.json'
import bg from './locales/bg.json'
import cs from './locales/cs.json'
import da from './locales/da.json'
import de from './locales/de.json'
import el from './locales/el.json'
import en from './locales/en.json'
import es from './locales/es.json'
import et from './locales/et.json'
import fi from './locales/fi.json'
import fr from './locales/fr.json'
import ga from './locales/ga.json'
import hr from './locales/hr.json'
import hu from './locales/hu.json'
import it from './locales/it.json'
import lt from './locales/lt.json'
import lv from './locales/lv.json'
import mt from './locales/mt.json'
import nl from './locales/nl.json'
import pl from './locales/pl.json'
import pt from './locales/pt.json'
import ro from './locales/ro.json'
import sk from './locales/sk.json'
import sl from './locales/sl.json'
import sv from './locales/sv.json'
import zhHans from './locales/zh-Hans.json'
import zhHant from './locales/zh-Hant.json'

type PluralMessage = Partial<Record<Intl.LDMLPluralRule, string>> & { other: string }
type Catalog = typeof en
type KeysOf<T> = { [K in keyof Catalog]: Catalog[K] extends T ? K : never }[keyof Catalog]
export type MessageKey = KeysOf<string>
type PluralKey = KeysOf<PluralMessage>
type Parameters = Record<string, string | number | null | undefined>

const catalogs: Record<string, Partial<Record<keyof Catalog, string | PluralMessage>>> = {
  af,
  bg,
  cs,
  da,
  de,
  el,
  en,
  es,
  et,
  fi,
  fr,
  ga,
  hr,
  hu,
  it,
  lt,
  lv,
  mt,
  nl,
  pl,
  pt,
  ro,
  sk,
  sl,
  sv,
  'zh-Hans': zhHans,
  'zh-Hant': zhHant,
}
export const languages = [
  { code: 'af', name: 'Afrikaans' },
  { code: 'bg', name: 'Български' },
  { code: 'cs', name: 'Čeština' },
  { code: 'da', name: 'Dansk' },
  { code: 'de', name: 'Deutsch' },
  { code: 'el', name: 'Ελληνικά' },
  { code: 'en', name: 'English' },
  { code: 'es', name: 'Español' },
  { code: 'et', name: 'Eesti' },
  { code: 'fi', name: 'Suomi' },
  { code: 'fr', name: 'Français' },
  { code: 'ga', name: 'Gaeilge' },
  { code: 'hr', name: 'Hrvatski' },
  { code: 'hu', name: 'Magyar' },
  { code: 'it', name: 'Italiano' },
  { code: 'lt', name: 'Lietuvių' },
  { code: 'lv', name: 'Latviešu' },
  { code: 'mt', name: 'Malti' },
  { code: 'nl', name: 'Nederlands' },
  { code: 'pl', name: 'Polski' },
  { code: 'pt', name: 'Português' },
  { code: 'ro', name: 'Română' },
  { code: 'sk', name: 'Slovenčina' },
  { code: 'sl', name: 'Slovenščina' },
  { code: 'sv', name: 'Svenska' },
  { code: 'zh-Hans', name: '简体中文' },
  { code: 'zh-Hant', name: '繁體中文' },
]

const storageKey = 'ui.language'
const selectedLanguage = ref('')
const browserLanguages = ref<readonly string[]>([])

function supportedLanguage(value: string) {
  if (!value) return
  try {
    const requested = new Intl.Locale(value)
    const code = requested.language === 'zh'
      ? `zh-${requested.maximize().script}`
      : requested.language
    return languages.find(language => language.code === code)?.code
  } catch (error) {
    if (!(error instanceof RangeError)) throw error
  }
}

export const configuredLocale = supportedLanguage(config.locale)

export const locale = computed(() =>
  selectedLanguage.value || configuredLocale || browserLanguages.value.map(supportedLanguage).find(Boolean) || 'en'
)

export const languagePreference = computed({
  get: () => selectedLanguage.value,
  set(value: string) {
    selectedLanguage.value = supportedLanguage(value) ?? ''
    if (selectedLanguage.value) localStorage.setItem(storageKey, selectedLanguage.value)
    else localStorage.removeItem(storageKey)
  },
})

const formattingLocale = computed(() => locale.value === 'pt' ? 'pt-PT' : locale.value)
const numberFormat = computed(() => new Intl.NumberFormat(formattingLocale.value))
const pluralRules = computed(() => new Intl.PluralRules(formattingLocale.value))
const englishPluralRules = new Intl.PluralRules('en')

function interpolate(message: string, params: Parameters) {
  return message.replace(/\{(\w+)\}/g, (_, name: string) => {
    const value = params[name]
    return typeof value === 'number' ? numberFormat.value.format(value) : value ?? ''
  })
}

export function translate(key: MessageKey, params: Parameters = {}) {
  const message = catalogs[locale.value]?.[key]
  return interpolate(typeof message === 'string' ? message : en[key], params)
}

function translateCount(key: PluralKey, count: number) {
  const message = catalogs[locale.value]?.[key]
  const hasTranslation = typeof message === 'object'
  const plural: PluralMessage = hasTranslation ? message : en[key]
  const category = (hasTranslation ? pluralRules.value : englishPluralRules).select(count)
  return interpolate(plural[category] ?? plural.other, { count })
}

declare module 'vue' {
  interface ComponentCustomProperties {
    $t: typeof translate
    $tc: typeof translateCount
  }
}

export function installI18n(app: App) {
  selectedLanguage.value = supportedLanguage(localStorage.getItem(storageKey) ?? '') ?? ''
  const updateBrowserLanguages = () => { browserLanguages.value = navigator.languages }
  updateBrowserLanguages()
  window.addEventListener('languagechange', updateBrowserLanguages)
  const stop = watchEffect(() => { document.documentElement.lang = locale.value })
  app.onUnmount(() => {
    stop()
    window.removeEventListener('languagechange', updateBrowserLanguages)
  })
  app.config.globalProperties.$t = translate
  app.config.globalProperties.$tc = translateCount
}

export interface Config {
  serverUrl: string
  locale: string
  preferencesEnabled: boolean
}

const env = (window as any).env

export const config: Config = {
  serverUrl: env?.SERVER_URL || '',
  locale: env?.LOCALE || '',
  preferencesEnabled: Boolean(env?.SERVER_URL),
}

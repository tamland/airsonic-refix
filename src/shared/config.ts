export interface Config {
  serverUrl: string
  locale: string
}

const env = (window as any).env

export const config: Config = {
  serverUrl: env?.SERVER_URL || '',
  locale: env?.LOCALE || '',
}

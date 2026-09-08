import vuetify, { transformAssetUrls } from 'vite-plugin-vuetify'

export default defineNuxtConfig({
  devtools: { enabled: true },
  modules: [
    '@pinia/nuxt',
    (_options, nuxt) => {
      nuxt.hooks.hook('vite:extendConfig', (config) => {
        config.plugins = config.plugins || []
        config.plugins.push(vuetify({ autoImport: true }))
      })
    },
  ],
  css: ['vuetify/styles', '@mdi/font/css/materialdesignicons.css', '~/assets/main.scss'],
  build: { transpile: ['vuetify'] },
  vite: {
    vue: {
      template: { transformAssetUrls },
    },
  },
  compatibilityDate: '2025-05-15',
})

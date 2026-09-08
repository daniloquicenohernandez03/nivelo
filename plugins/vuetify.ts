import { createVuetify } from 'vuetify'
import * as components from 'vuetify/components'
import * as directives from 'vuetify/directives'

export default defineNuxtPlugin((nuxtApp) => {
  const vuetify = createVuetify({
    components,
    directives,
    theme: {
      defaultTheme: 'financeTheme',
      themes: {
        financeTheme: {
          dark: false,
          colors: {
            background: '#F5F7FB',
            surface: '#FFFFFF',
            primary: '#182235',
            secondary: '#6B7280',
            success: '#168A5B',
            warning: '#D99116',
            error: '#D14343',
            info: '#3B82F6',
          },
        },
      },
    },
    defaults: {
      VCard: { rounded: 'xl', elevation: 0 },
      VBtn: { rounded: 'lg', elevation: 0 },
    },
  })

  nuxtApp.vueApp.use(vuetify)
})

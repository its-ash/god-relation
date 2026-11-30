import { defineNuxtConfig } from 'nuxt/config'

export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },
  ssr: false,
  app: {
    head: {
      title: 'Devajala - Hindu Mythology Relations',
      meta: [
        { name: 'color-scheme', content: 'light dark' },
        { name: 'description', content: 'An interactive genealogy graph of Hindu mythology: deities, avatars, sages, and epic families.' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1, viewport-fit=cover' }
      ],
      link: [
        { rel: 'icon', type: 'image/svg+xml', href: 'favicon.svg' }
      ],
      script: [
        {
          innerHTML: "try{var s=localStorage.getItem('devajala-color-scheme');if(s==='light'||s==='dark'){document.querySelector('meta[name=\"color-scheme\"]')?.setAttribute('content',s)}}catch(e){}"
        }
      ]
    }
  },
  css: [
    '@fontsource-variable/geist/index.css',
    '@fontsource-variable/newsreader/opsz.css',
    '@fontsource-variable/newsreader/opsz-italic.css',
    '@fontsource-variable/jetbrains-mono/index.css',
    '@fontsource/noto-sans-devanagari/devanagari-400.css',
    '@fontsource/noto-sans-devanagari/devanagari-500.css',
    '@fontsource/noto-serif-devanagari/devanagari-400.css',
    '@fontsource/noto-serif-devanagari/devanagari-500.css',
    '~/assets/css/main.css'
  ],
  typescript: { strict: true }
})

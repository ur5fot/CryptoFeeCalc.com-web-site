export default defineNuxtConfig({
  compatibilityDate: '2025-12-21',
  experimental: {
    appManifest: true
  },
  ssr: true,
  routeRules: {
    // The asset folder itself has no page; Google found it and reported a 404
    '/_nuxt/': { redirect: { to: '/', statusCode: 301 } }
  },
  runtimeConfig: {
    public: {
      apiBase: process.env.NUXT_PUBLIC_API_BASE || 'https://api.cryptofeecalc.com',
      // Cloudflare Turnstile site key for the feedback form; the form stays hidden while it is empty
      turnstileSiteKey: process.env.NUXT_PUBLIC_TURNSTILE_SITE_KEY || ''
    }
  },
  app: {
    head: {
      charset: 'utf-8',
      viewport: 'width=device-width, initial-scale=1'
    }
  }
})

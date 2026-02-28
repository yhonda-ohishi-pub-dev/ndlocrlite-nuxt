// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },
  modules: ['@nuxt/ui'],
  css: ['~/assets/css/main.css'],

  // Cloudflare Workers deployment
  nitro: {
    preset: 'cloudflare_module',
  },

  // R2 bucket URL for ONNX models — override via NUXT_PUBLIC_MODEL_BASE_URL
  runtimeConfig: {
    public: {
      modelBaseUrl: '',
    },
  },

  // COOP/COEP headers required for SharedArrayBuffer (onnxruntime-web)
  routeRules: {
    '/**': {
      headers: {
        'Cross-Origin-Opener-Policy': 'same-origin',
        'Cross-Origin-Embedder-Policy': 'credentialless',
      },
    },
  },

  vite: {
    // Prevent Vite pre-bundling from corrupting WASM binaries
    optimizeDeps: {
      exclude: ['onnxruntime-web', 'onnxruntime-web/wasm'],
    },
    // Web Workers as ES modules
    worker: {
      format: 'es',
    },
    build: {
      target: 'esnext',
    },
  },
})

import { defineConfig, loadEnv, mergeConfig } from 'vite'
import shared from '../../vite.config.ts'
import { editionOrigins } from './destinations.ts'

export default defineConfig(({ mode }) => {
  const env = mode === 'preview' ? loadEnv(mode, import.meta.dirname, 'PREVIEW_') : {}
  const { offline, online } = editionOrigins(mode, env)
  return mergeConfig(shared, {
    define: {
      'import.meta.env.VITE_OFFLINE_URL': JSON.stringify(offline + '/'),
      'import.meta.env.VITE_REGISTER_URL': JSON.stringify(online + '/register'),
    },
    build: { outDir: mode === 'production' ? 'dist' : mode + '/dist' },
  })
})

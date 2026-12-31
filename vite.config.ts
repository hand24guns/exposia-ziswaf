import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  // Setiap root aplikasi menyimpan cache sendiri saat tiga server aktif bersamaan.
  cacheDir: 'node_modules/.vite',
  plugins: [vue()],
})

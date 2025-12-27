import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  optimizeDeps: {
    exclude: ['stable-diffusion-webui']
  },
  server: {
    fs: {
      strict: false
    },
    watch: {
      ignored: ['**/stable-diffusion-webui/**']
    }
  }
})
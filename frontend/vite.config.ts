import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// The build goes to ../web, which the Python server publishes at http://localhost:8000.
// Relative paths keep the same files usable from any folder or static host.
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
<<<<<<< HEAD
  build: { outDir: '../web', emptyOutDir: true, chunkSizeWarningLimit: 1200 },
=======
  build: { outDir: 'dist', emptyOutDir: true, chunkSizeWarningLimit: 1200 },
>>>>>>> 0f4734fcef84a25f519a4869ca86900340b9cde5
  server: { proxy: { '/api': 'http://localhost:8000' } },
})

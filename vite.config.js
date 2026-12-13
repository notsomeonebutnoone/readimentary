import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // The speech worker is an ES module: it loads its library with a runtime import().
  worker: { format: 'es' },
})

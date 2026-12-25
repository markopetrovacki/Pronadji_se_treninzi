import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],
  // Backend dozvoljava pozive samo sa adrese http://localhost:3000
  server: { port: 3000, strictPort: true },
})

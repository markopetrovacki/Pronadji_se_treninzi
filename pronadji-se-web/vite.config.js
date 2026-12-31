import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Viber, WhatsApp i društvene mreže traže punu adresu slike. Na Vercel-u se uzima sama.
const domain = process.env.VERCEL_PROJECT_PRODUCTION_URL
const siteUrl = {
  name: 'adresa-sajta',
  transformIndexHtml: (html) => html.replaceAll('%ADRESA_SAJTA%', domain ? `https://${domain}` : ''),
}

export default defineConfig({
  plugins: [react(), siteUrl],
  // Backend dozvoljava pozive samo sa adrese http://localhost:3000
  server: { port: 3000, strictPort: true },
})

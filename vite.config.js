import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // listen on every address, so both http://localhost:5173 and http://127.0.0.1:5173 answer (Spotify's redirect
  // must be the loopback IP; on Windows "localhost" alone resolves to IPv6 and 127.0.0.1 would refuse)
  server: { host: true, port: 5173 },
  preview: { host: true, port: 4173 },
})

import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // The backend allows this exact address (DASHBOARD_URL), so never pick another port.
  server: { port: 5173, strictPort: true },
})

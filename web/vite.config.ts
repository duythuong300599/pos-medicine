import path from 'path'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// Mỗi lần build có một mã phiên bản riêng, vừa nhúng vào bundle (__APP_VERSION__) vừa ghi ra version.json.
// App so hai giá trị này để biết đã có bản mới hay chưa (xem src/hooks/use-app-update-check.ts).
const buildId = String(Date.now())

const emitVersionFile = (): Plugin => ({
  name: 'emit-version-file',
  apply: 'build',
  generateBundle() {
    this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify({ version: buildId }) })
  },
})

// https://vite.dev/config/
export default defineConfig(({ command }) => ({
  base: process.env.GITHUB_PAGES ? '/pos-medicine/' : '/',
  plugins: [react(), tailwindcss(), emitVersionFile()],
  define: {
    __APP_VERSION__: JSON.stringify(command === 'build' ? buildId : 'dev'),
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
}))

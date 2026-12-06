/// <reference types="vitest/config" />
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'node:path'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const target = env.VITE_DEV_PROXY_TARGET || 'http://localhost:3969'
  const proxy = Object.fromEntries(
    ['/v1', '/sys', '/health', '/openapi.json'].map((p) => [p, { target, changeOrigin: true }]),
  )
  return {
    plugins: [react(), tailwindcss()],
    resolve: { alias: { '@': path.resolve(__dirname, 'src') } },
    server: { port: 2905, proxy },
    build: {
      sourcemap: false,
      // Tách thư viện ít thay đổi ra chunk riêng: deploy code app không làm
      // trình duyệt tải lại cả ~1MB antd/react đã cache.
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (!id.includes('node_modules')) return
            if (/[\\/]node_modules[\\/](react|react-dom|react-router|scheduler)[\\/]/.test(id))
              return 'vendor-react'
            if (/[\\/]node_modules[\\/](antd|@ant-design|rc-[^\\/]+|@rc-component)[\\/]/.test(id))
              return 'vendor-antd'
            if (/[\\/]node_modules[\\/](dayjs|@tanstack)[\\/]/.test(id)) return 'vendor-misc'
          },
        },
      },
    },
    test: {
      environment: 'jsdom',
      pool: 'forks',
      globals: true,
      setupFiles: ['src/test/setup.ts'],
      css: false,
      exclude: ['e2e/**', 'node_modules/**'],
    },
  }
})

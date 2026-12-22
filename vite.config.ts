import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  // 상대 경로: GitHub Pages의 하위 폴더와 나중의 Capacitor 앱에서 같은 빌드를 쓴다.
  base: './',
  define: {
    __BUILD_ID__: JSON.stringify(process.env.GITHUB_SHA?.slice(0, 7) ?? 'local'),
  },
  plugins: [
    react(),
    VitePWA({
      // 대화 도중 멋대로 새로고침되지 않도록, 업데이트는 사용자가 누를 때만 적용한다.
      registerType: 'prompt',
      includeAssets: [],
      manifest: {
        name: '이자카야 단골 되기',
        short_name: '이자카야',
        description: '일본어 잡담을 연습하는 픽셀아트 이자카야',
        lang: 'ko',
        start_url: './',
        scope: './',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#2b1d1a',
        theme_color: '#2b1d1a',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // online-check.txt는 일부러 뺀다. 실제로 인터넷이 되는지 확인하는 파일이라 캐시되면 안 된다.
        globPatterns: ['**/*.{js,css,html,woff2,png,json,webmanifest}'],
        cleanupOutdatedCaches: true,
      },
    }),
  ],
  test: { include: ['tests/**/*.test.ts'] },
})

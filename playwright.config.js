import { defineConfig } from '@playwright/test'
export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.js',
  workers: 2,
  use: { baseURL:'http://127.0.0.1:3843', reducedMotion:'reduce' },
  webServer: {
    command:'python3 -m http.server 3843 --bind 127.0.0.1 --directory build',
    url:'http://127.0.0.1:3843',
    stderr:'ignore'
  },
  projects: [
    { name:'chromium', use:{ browserName:'chromium' } },
    { name:'firefox', testIgnore:'**/chromium.spec.js', use:{ browserName:'firefox' } },
    { name:'webkit', testIgnore:'**/chromium.spec.js', use:{ browserName:'webkit', launchOptions:{ executablePath:process.env.WEBKIT_BIN } } }
  ]
})

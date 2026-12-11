const { defineConfig } = require('@playwright/test');

module.exports = defineConfig({
  testDir: './e2e',
  timeout: 30000,
  fullyParallel: true,
  reporter: [['list'], ['json', { outputFile: 'test-results/responsive-audit.json' }]],
  use: {
    baseURL: process.env.E2E_BASE_URL || 'http://localhost:5000',
    browserName: 'chromium',
    headless: true
  },
  projects: [
    { name: '1-small-phone-320',     use: { viewport: { width: 320,  height: 568 },  isMobile: true, hasTouch: true } },
    { name: '2-mobile-portrait-375', use: { viewport: { width: 375,  height: 812 },  isMobile: true, hasTouch: true } },
    { name: '3-mobile-large-414',    use: { viewport: { width: 414,  height: 896 },  isMobile: true, hasTouch: true } },
    { name: '4-mobile-land-667',     use: { viewport: { width: 667,  height: 375 },  isMobile: true, hasTouch: true } },
    { name: '5-tablet-portrait-768', use: { viewport: { width: 768,  height: 1024 }, hasTouch: true } },
    { name: '6-tablet-land-1024',    use: { viewport: { width: 1024, height: 768 },  hasTouch: true } },
    { name: '7-laptop-1280',         use: { viewport: { width: 1280, height: 800 } } },
    { name: '8-desktop-wide-1440',   use: { viewport: { width: 1440, height: 900 } } }
  ]
});

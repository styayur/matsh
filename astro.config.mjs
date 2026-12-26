// @ts-check
import { defineConfig } from 'astro/config';

// GitHub Pages project site: served under https://styayur.github.io/matsh/
export default defineConfig({
  output: 'static',
  site: 'https://styayur.github.io/matsh/',
  base: '/matsh/',
  trailingSlash: 'never',
  redirects: {
    '/': '/zh-CN',
  },
  build: {
    inlineStylesheets: 'auto',
  },
  devToolbar: { enabled: false },
  prefetch: false,
});

import { defineConfig } from 'astro/config';

export default defineConfig({
  site: process.env.PORTFOLIO_SITE_URL || 'https://pirite08.github.io',
  base: process.env.PORTFOLIO_BASE_PATH || '/',
  trailingSlash: 'always',
  output: 'static',
});

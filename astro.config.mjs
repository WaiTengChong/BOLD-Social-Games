// @ts-check
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath } from 'node:url';

// ponytail: local dev uses site root; production build keeps GitHub Pages prefix
const isDev = process.argv.includes('dev');

// https://astro.build/config
export default defineConfig({
  site: 'https://waitengchong.github.io',
  base: isDev ? '/' : '/BOLD-Social-Games',
  trailingSlash: 'always',
  integrations: [react()],
  vite: {
    plugins: [tailwindcss()],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
  },
});
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, type HtmlTagDescriptor, type Plugin } from 'vite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/**
 * Above-the-fold font files to preload (source file names from Fontsource,
 * referenced in src/styles/fonts.css). Mono is intentionally not preloaded.
 */
const PRELOADED_FONTS = [
  'instrument-serif-latin-400-normal.woff2',
  'geist-latin-wght-normal.woff2',
];

/**
 * Injects <link rel="preload"> tags for the hashed font assets Vite emits.
 * Build-only: in dev the fonts load through the CSS as usual. Fails the build
 * if a listed font is missing, so a renamed file can't silently drop a preload.
 */
function fontPreload(fileNames: string[]): Plugin {
  let base = '/';

  return {
    name: 'veyra:font-preload',
    apply: 'build',
    configResolved(config) {
      base = config.base;
    },
    transformIndexHtml: {
      order: 'post',
      handler(_html, ctx) {
        const outputs = Object.values(ctx.bundle ?? {});

        return fileNames.map((fileName): HtmlTagDescriptor => {
          const asset = outputs.find(
            (output) =>
              output.type === 'asset' &&
              output.names.some((name) => name.endsWith(fileName)),
          );

          if (!asset) {
            throw new Error(
              `[veyra:font-preload] "${fileName}" was not emitted. Check src/styles/fonts.css.`,
            );
          }

          return {
            tag: 'link',
            attrs: {
              rel: 'preload',
              as: 'font',
              type: 'font/woff2',
              href: `${base}${asset.fileName}`,
              crossorigin: '',
            },
            injectTo: 'head',
          };
        });
      },
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), fontPreload(PRELOADED_FONTS)],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:4000',
        changeOrigin: true,
      },
    },
  },
});

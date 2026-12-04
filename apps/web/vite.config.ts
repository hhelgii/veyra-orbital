import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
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

/** Landing entry budget, gzip bytes (react-dom alone is ~60 kB). */
const ENTRY_GZIP_BUDGET = 100_000;
/** Packages that must stay in their lazy chunks, never in the landing entry. */
const LAZY_ONLY_PACKAGES = ['zod', 'motion', 'framer-motion', 'three'];

/**
 * Fails the build if the entry chunk outgrows its budget or pulls in a
 * package that belongs in a lazy chunk (Zod → reservation flow, Motion →
 * journey sequence, Three.js → journey scene). Guards the code-splitting
 * that keeps first load light.
 */
function entryBudget(): Plugin {
  return {
    name: 'veyra:entry-budget',
    apply: 'build',
    generateBundle(_options, bundle) {
      for (const chunk of Object.values(bundle)) {
        if (chunk.type !== 'chunk' || !chunk.isEntry) continue;

        const leaked = LAZY_ONLY_PACKAGES.filter((name) =>
          chunk.moduleIds.some((id) => id.replaceAll('\\', '/').includes(`/node_modules/${name}/`)),
        );
        if (leaked.length > 0) {
          this.error(`Entry chunk ${chunk.fileName} includes ${leaked.join(', ')}; it must stay lazy-loaded.`);
        }

        const gzipBytes = gzipSync(chunk.code).length;
        if (gzipBytes > ENTRY_GZIP_BUDGET) {
          this.error(`Entry chunk ${chunk.fileName} is ${gzipBytes} B gzip, over the ${ENTRY_GZIP_BUDGET} B budget.`);
        }
      }
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), fontPreload(PRELOADED_FONTS), entryBudget()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  build: {
    // The lazy Three.js chunk (~535 kB min, ~134 kB gzip) loads only near the
    // journey section; the landing entry has its own, stricter budget above.
    chunkSizeWarningLimit: 600,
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

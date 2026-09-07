import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { readFileSync, existsSync } from 'fs';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function readShowcasePrerender(fileName) {
  const filePath = path.join(__dirname, 'src/static', fileName);
  if (!existsSync(filePath)) return '';
  return readFileSync(filePath, 'utf8');
}

function injectKliqIndexHtml(html) {
  const version =
    process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 12) ||
    process.env.npm_package_version ||
    'dev';

  let out = html.replaceAll('__KLIQ_APP_VERSION__', version);

  const showcaseCss = readShowcasePrerender('showcase-prerender.css');
  if (showcaseCss) {
    out = out.replace('/* KLIQ_SHOWCASE_CSS */', showcaseCss);
  }

  const generatedBody = readShowcasePrerender('generated/showcase-prerender.html');
  if (generatedBody) {
    out = out.replace('<!-- KLIQ_SHOWCASE_BODY -->', generatedBody.trim());
  }

  return out;
}

let contentSecurityPolicy = '';
try {
  contentSecurityPolicy = readFileSync(
    path.join(__dirname, 'config', 'content-security-policy.txt'),
    'utf8'
  ).trim();
} catch (_) {
  /* optional */
}

/**
 * Vite forwards browser requests to `/api/*` → Express (`npm run backend`).
 * If nothing listens on that host:port you get ECONNREFUSED in the terminal — start the API
 * or run `npm run dev:all` (backend + Vite together). Override with `VITE_API_PROXY_TARGET`
 * in `.env.local` if `PORT` in `backend/.env` is not 3001.
 */
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const apiProxyTarget =
    (env.VITE_API_PROXY_TARGET || env.API_PROXY_TARGET || '').trim() ||
    'http://localhost:3001';

  const apiProxy = {
    '/api': {
      target: apiProxyTarget,
      changeOrigin: true,
    },
  };

  return {
    plugins: [
      react(),
      {
        name: 'inject-kliq-index-html',
        transformIndexHtml: injectKliqIndexHtml,
      },
    ],
    resolve: {
      alias: { '@': path.resolve(__dirname, 'src') },
    },
    define: {
      __APP_VERSION__: JSON.stringify(process.env.npm_package_version || '0.0.0'),
    },
    server: {
      port: 3000,
      strictPort: true,
      open: true,
      proxy: apiProxy,
    },
    preview: {
      port: 3000,
      proxy: apiProxy,
      ...(contentSecurityPolicy
        ? { headers: { 'Content-Security-Policy': contentSecurityPolicy } }
        : {}),
    },
    build: {
      outDir: 'dist',
      sourcemap: false,
      chunkSizeWarningLimit: 2000,
      /** Faster JS on modern browsers; smaller bundles than ES2015 default */
      target: 'es2022',
      cssMinify: true,
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (!id.includes('node_modules')) return;
            if (/[/\\]react(?:-dom)?[/\\]|[/\\]scheduler[/\\]|[/\\]react-router/.test(id)) {
              return 'vendor-react';
            }
            if (id.includes('framer-motion')) return 'vendor-motion';
            if (id.includes('agora-rtc-sdk-ng')) return 'vendor-agora';
            if (id.includes('lucide-react')) return 'vendor-icons';
            if (id.includes('@radix-ui')) return 'vendor-radix';
            if (id.includes('recharts')) return 'vendor-charts';
            if (id.includes('zustand') || id.includes('@tanstack/react-query')) return 'vendor-state';
            return undefined;
          },
        },
      },
    },
  };
});

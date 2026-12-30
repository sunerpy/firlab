/**
 * Draws the still pictures of the keyboard (src/.vitepress/theme/keyboard/views.ts) into
 * src/public/keyboard/. Run it after a change to the keyboard's shape, colours or cameras:
 *
 *     node scripts/keyboard-stills.mjs [port]
 *
 * It serves one page. Open it in Chrome: the page draws every picture with the site's own code,
 * sends them back and says when it is done; the script then ends.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

// Vite comes with VitePress and is not a dependency of its own here.
const require = createRequire(createRequire(import.meta.url).resolve('vitepress'));
const { createServer } = await import(new URL('./dist/node/index.js', pathToFileURL(require.resolve('vite/package.json'))).href);

const site = fileURLToPath(new URL('..', import.meta.url));
const out = fileURLToPath(new URL('../src/public/keyboard/', import.meta.url));
mkdirSync(out, { recursive: true });

const server = await createServer({
  configFile: false,
  root: fileURLToPath(new URL('./keyboard-stills/', import.meta.url)),
  server: { port: Number(process.argv[2] ?? 5180), strictPort: true, host: '127.0.0.1', fs: { allow: [site] } },
  plugins: [
    {
      name: 'voltip:keep-stills',
      configureServer({ middlewares }) {
        middlewares.use('/keep/', (request, response) => {
          const name = /^\/([a-z-]+\.webp)$/.exec(request.url ?? '')?.[1];
          const parts = [];
          request.on('data', (part) => parts.push(part));
          request.on('end', () => {
            if (name && request.method === 'PUT') writeFileSync(`${out}${name}`, Buffer.concat(parts));
            response.statusCode = name ? 204 : 404;
            response.end();
            if (request.url === '/done') setTimeout(() => server.close().then(() => process.exit(0)), 100);
          });
        });
      },
    },
  ],
});
await server.listen();
server.printUrls();

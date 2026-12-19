import type { AstroIntegration } from 'astro';
import { writeFile } from 'node:fs/promises';

/**
 * Dev-only tool for picking the hero pill pictures: adds the /dev/hero-pictures
 * page and the endpoint it saves to. Neither exists in a build.
 */
export function heroPicturesTool(): AstroIntegration {
  let root: URL;
  return {
    name: 'hero-pictures-tool',
    hooks: {
      'astro:config:setup': ({ command, config, injectRoute, updateConfig }) => {
        root = config.root;
        if (command === 'dev') {
          // The dev server reloads every page when a file under src/ changes,
          // which would reset the picker on each save. Pages read the file
          // from disk on each request, so nothing needs the watcher.
          updateConfig({ vite: { server: { watch: { ignored: ['**/src/data/hero-pictures.json'] } } } });
          injectRoute({ pattern: '/dev/hero-pictures', entrypoint: new URL('src/dev/hero-pictures/page.astro', root) });
        }
      },
      'astro:server:setup': ({ server }) => {
        server.middlewares.use('/dev/hero-pictures/save', (req, res) => {
          let body = '';
          req.on('data', (chunk) => (body += chunk));
          req.on('end', async () => {
            const picks = (JSON.parse(body) as Record<string, unknown>[]).map(({ src, x, y, zoom }) => ({
              src: String(src),
              x: Number(x),
              y: Number(y),
              zoom: Number(zoom),
            }));
            await writeFile(new URL('src/data/hero-pictures.json', root), JSON.stringify(picks, null, 2) + '\n');
            res.end('ok');
          });
        });
      },
    },
  };
}

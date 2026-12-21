import type { AstroIntegration } from 'astro';

/**
 * Dev-only page that shows any Lab demo, published or not, in the Lab shell:
 * /dev/lab/<slug>. Unpublished demos have no page otherwise. Not in a build.
 */
export function labPreviewTool(): AstroIntegration {
  return {
    name: 'lab-preview-tool',
    hooks: {
      'astro:config:setup': ({ command, config, injectRoute }) => {
        if (command === 'dev') {
          injectRoute({ pattern: '/dev/lab/[slug]', entrypoint: new URL('src/dev/lab-preview/page.astro', config.root) });
        }
      },
    },
  };
}

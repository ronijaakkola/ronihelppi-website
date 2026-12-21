export const SITE_NAME = 'Roni Helppi';

/**
 * The browser's title for a page: its name, then the site name. The home page
 * is the site name alone.
 *
 * Link previews do not use this. They show the page's name on its own
 * (`og:title`), because they print the site name beside it (`og:site_name`).
 */
export function documentTitle(name: string): string {
  return name === SITE_NAME ? SITE_NAME : `${name} | ${SITE_NAME}`;
}

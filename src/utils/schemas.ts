import { getImage } from 'astro:assets';
import portrait from '../assets/roni-portrait-cutout.png';
import { bio, contact } from '../data/profile';

const SITE = 'https://ronihelppi.com';

/** Names the site's owner on every page, so they all describe one person. */
export const personRef = {
  '@type': 'Person' as const,
  '@id': `${SITE}/#person`,
  name: 'Roni Helppi',
  url: SITE,
};

/** The full description behind `personRef`, for the home and About pages. */
export async function getPersonSchema() {
  const image = await getImage({ src: portrait, width: 840, format: 'webp', quality: 82 });
  return {
    ...personRef,
    image: new URL(image.src, SITE).href,
    email: contact.email,
    description: bio,
    jobTitle: 'Senior Product Designer',
    worksFor: {
      '@type': 'Organization' as const,
      name: 'Reaktor',
      url: 'https://reaktor.com',
    },
    // Former employers and university, so agents can reconstruct the career path
    // that the About page and llms.txt describe in prose.
    alumniOf: [
      { '@type': 'Organization' as const, name: 'Gofore' },
      { '@type': 'Organization' as const, name: 'Leadin' },
      { '@type': 'Organization' as const, name: 'Atostek' },
      { '@type': 'CollegeOrUniversity' as const, name: 'Tampere University' },
    ],
    knowsAbout: [
      'Product Design',
      'User Experience Design',
      'Software Engineering',
      'Artificial Intelligence',
      'Generative AI',
      'Game Development',
    ],
    sameAs: [contact.x, contact.linkedin, contact.github],
  };
}

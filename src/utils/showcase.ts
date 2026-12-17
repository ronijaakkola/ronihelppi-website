import type { ImageMetadata } from 'astro';

export interface ShowcasePicture {
  src: ImageMetadata;
  alt: string;
  /** CSS object-position for the crop */
  position?: string;
}

/** The parts of a project entry the home page's picture row reads. */
export interface ShowcaseProject {
  id: string;
  data: {
    showcase?: ShowcasePicture[];
    coverImage?: ImageMetadata;
    coverImageAlt?: string;
  };
}

/**
 * The pictures for the home page's moving row, in order: every project's first
 * picture, then every project's second, and so on, so neighbouring pictures
 * come from different projects. A project without `showcase` pictures shows
 * its cover.
 */
export function showcaseRow<P extends ShowcaseProject>(projects: P[]): { project: P; picture: ShowcasePicture }[] {
  const pictures = projects.map((project) =>
    project.data.showcase?.length
      ? project.data.showcase
      : project.data.coverImage
        ? [{ src: project.data.coverImage, alt: project.data.coverImageAlt ?? '' }]
        : [],
  );

  const row: { project: P; picture: ShowcasePicture }[] = [];
  const rounds = Math.max(0, ...pictures.map((list) => list.length));
  for (let round = 0; round < rounds; round++) {
    projects.forEach((project, i) => {
      const picture = pictures[i][round];
      if (picture) row.push({ project, picture });
    });
  }
  return row;
}

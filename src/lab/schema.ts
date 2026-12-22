import { z } from 'astro/zod';

// Metadata every demo folder exports from `meta.ts`. The slug is the folder
// name, never a field here, so it cannot drift from the URL and asset paths.
export const labMetaSchema = z.object({
  title: z.string().min(1),
  /** Shown under the demo when present. Most demos need none. */
  description: z.string().min(1).optional(),
  /**
   * One line for search results, link previews and llms.txt, never shown on the
   * page. A published demo without a `description` needs it.
   */
  seoDescription: z.string().min(1).optional(),
  date: z.coerce.date(),
  published: z.boolean(),
  tags: z.array(z.string()).default([]),
  /** CSS aspect-ratio of the stage, e.g. "4 / 3". Defaults to 4:3. */
  aspectRatio: z.string().regex(/^\d+(\.\d+)?\s*\/\s*\d+(\.\d+)?$/).default('4 / 3'),
  /** The stage's aspect-ratio on phones (viewports up to 600px), for a demo that lays itself out taller there. */
  phoneAspectRatio: z.string().regex(/^\d+(\.\d+)?\s*\/\s*\d+(\.\d+)?$/).optional(),
  /** Show a "requires a pointer device" note on coarse-pointer devices. */
  requiresPointer: z.boolean().default(false),
  /** Slug of a related writing entry. */
  post: z.string().optional(),
});

export type LabMeta = z.infer<typeof labMetaSchema>;
export type LabMetaInput = z.input<typeof labMetaSchema>;

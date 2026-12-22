const VIDEO = /\.(mp4|webm|ogv|ogg|mov)$/i;

function embedText(inner: string): string {
  const [file, ...rest] = inner.split('|').map((part) => part.trim());
  const caption = rest.filter((part) => !/^\d+(x\d+)?$/.test(part)).join('|');
  return caption && `[${VIDEO.test(file) ? 'Video' : 'Image'}: ${caption}]`;
}

function convertProse(text: string, site: URL): string {
  return text
    // Pull quotes repeat a sentence of the body
    .replace(/<aside[^>]*aria-hidden="true"[^>]*>[\s\S]*?<\/aside>/g, '')
    .replace(/^\[toc\]$/gm, '')
    .replace(/!\[\[((?:[^\]]|\](?!\]))+)\]\]/g, (_, inner: string) => embedText(inner))
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, (_, alt: string) => alt && `[Image: ${alt}]`)
    .replace(/\]\((\/[^)\s]*)\)/g, (_, path: string) => `](${new URL(path, site).href})`)
    .replace(/^(#{1,6})(?=\s)/gm, (marks) => '#'.repeat(Math.min(marks.length + 2, 6)))
    .replace(/\n{3,}/g, '\n\n');
}

/**
 * The markdown of a post, project or Lab write-up, made ready to sit under a
 * `###` title in llms-full.txt: headings move two levels down, media embeds
 * become their captions, and what only matters on the rendered page goes.
 * Links stay, and fenced code is left exactly as written.
 */
export function llmMarkdown(body: string, site: URL): string {
  const out: string[] = [];
  let prose: string[] = [];
  let fence = '';

  const flush = () => {
    if (prose.length) out.push(convertProse(prose.join('\n'), site));
    prose = [];
  };

  for (const line of body.split(/\r?\n/)) {
    const marks = line.match(/^ {0,3}(`{3,}|~{3,})(.*)$/);
    if (fence) {
      out.push(line);
      if (marks && marks[1].startsWith(fence) && !marks[2].trim()) fence = '';
    } else if (marks) {
      flush();
      out.push(line);
      fence = marks[1];
    } else {
      prose.push(line);
    }
  }
  flush();

  return out.join('\n').trim();
}

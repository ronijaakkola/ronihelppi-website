/** A content tag without the `#` that Obsidian writes before it. */
export const tagName = (tag: string) => tag.replace(/^#/, '');

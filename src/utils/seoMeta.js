/**
 * Default max length for meta name="description" / og:description / twitter:description.
 * Matches common SEO Spider / Moz limits (~155). Lower this if your crawler uses a stricter cap.
 */
export const META_DESCRIPTION_MAX = 155;

/**
 * Truncates text to META_DESCRIPTION_MAX, preferring a word boundary.
 * @param {string} [text]
 * @returns {string|undefined}
 */
export function truncateMetaDescription(text) {
  if (text == null || text === '') return text;
  const s = String(text).trim();
  if (s.length <= META_DESCRIPTION_MAX) return s;
  const cut = s.slice(0, META_DESCRIPTION_MAX - 1);
  const lastSpace = cut.lastIndexOf(' ');
  const base =
    lastSpace > META_DESCRIPTION_MAX * 0.35 ? cut.slice(0, lastSpace) : cut.slice(0, META_DESCRIPTION_MAX - 3);
  return `${base.trimEnd()}…`;
}

/**
 * Base-path aware URL helpers. Pure functions so they are unit-testable
 * without a Vite context; pages pass `import.meta.env.BASE_URL`.
 */

/** Join a site-relative path onto a base. Always returns a leading-slash path. */
export function siteUrl(base: string, path: string): string {
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  const cleanPath = path.replace(/^\/+/, '');
  return `${normalizedBase}${cleanPath}`;
}

/** Apply the deployment base to authored site-relative links. */
export function authoredLink(base: string, url: string): string {
  return url.startsWith('/') && !url.startsWith('//') ? siteUrl(base, url) : url;
}

/** Absolute URL for canonical/sitemap output. */
export function absoluteSiteUrl(origin: string, base: string, path: string): string {
  return new URL(siteUrl(base, path), origin).toString();
}

/**
 * Absolute (base-prefixed) link for use on the 404 page, which GitHub Pages
 * may serve at arbitrary nested paths.
 */
export function absoluteLink(base: string, path: string): string {
  const normalizedBase = base.startsWith('/') ? base : `/${base}`;
  return siteUrl(normalizedBase, path);
}

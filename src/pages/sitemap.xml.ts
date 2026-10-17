import type { APIRoute } from 'astro';
import { siteConfig } from '../site.config';
import { absoluteSiteUrl } from '../lib/url';

const ROUTES = ['/', '/projects/', '/research/', '/experience/'] as const;

export const GET: APIRoute = () => {
  const base = import.meta.env.BASE_URL;
  const entries = ROUTES.map(
    (route) =>
      `  <url><loc>${absoluteSiteUrl(siteConfig.deployment.origin, base, route)}</loc></url>`,
  ).join('\n');
  const xml =
    '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    `${entries}\n` +
    '</urlset>\n';
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};

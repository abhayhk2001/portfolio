import type { APIRoute } from 'astro';
import { resolvePresentationMode, siteConfig } from '../site.config';
import { absoluteSiteUrl } from '../lib/url';

export const GET: APIRoute = () => {
  const base = import.meta.env.BASE_URL;
  if (resolvePresentationMode() === 'skeleton') {
    return new Response('User-agent: *\nDisallow: /\n', {
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    });
  }
  const sitemap = absoluteSiteUrl(siteConfig.deployment.origin, base, '/sitemap.xml');
  return new Response(`User-agent: *\nAllow: /\n\nSitemap: ${sitemap}\n`, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};

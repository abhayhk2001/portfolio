/**
 * Social preview image (Open Graph / Twitter card).
 *
 * Emitted only in content mode: skeleton builds must contain no raster
 * images at all, so the PNG lives in src/assets/ rather than public/ and
 * this route produces no paths in skeleton mode. The image is generic (no
 * authored content); its source is src/assets/og-image.svg.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { APIRoute, GetStaticPaths } from 'astro';
import { resolvePresentationMode } from '../site.config';

export const getStaticPaths: GetStaticPaths = () =>
  resolvePresentationMode() === 'content' ? [{ params: { name: 'og-image' } }] : [];

export const GET: APIRoute = () => {
  const png = readFileSync(resolve(process.cwd(), 'src', 'assets', 'og-image.png'));
  return new Response(png, { headers: { 'Content-Type': 'image/png' } });
};

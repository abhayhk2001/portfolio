// @ts-check
import { defineConfig } from 'astro/config';
import { siteConfig, resolveBase, resolveOutDir } from './src/site.config.ts';

export default defineConfig({
  site: siteConfig.deployment.origin,
  base: resolveBase(),
  output: 'static',
  trailingSlash: 'always',
  build: {
    format: 'directory',
  },
  compressHTML: true,
  scopedStyleStrategy: 'where',
  outDir: resolveOutDir(),
});

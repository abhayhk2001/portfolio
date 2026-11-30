/**
 * E2E preparation: builds a content-mode fixture build into ./dist so the
 * Playwright suite can exercise real content rendering, the project filter,
 * and the contribution calendar against `scripts/serve-dist.mjs`.
 *
 * Authored content is backed up and restored (with a skeleton rebuild) by
 * tests/e2e/teardown.ts.
 */
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, renameSync, rmSync, copyFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const ROOT = resolve(import.meta.dirname, '..');
const CONTENT = join(ROOT, 'src', 'content');
const BACKUP = join(ROOT, '.e2e-content-backup');
const SNAPSHOT = join(ROOT, 'src', 'data', 'github-snapshot.json');
const NODE = process.execPath;
const ASTRO = join(ROOT, 'node_modules', '.bin', 'astro');

if (existsSync(BACKUP)) rmSync(BACKUP, { recursive: true, force: true });
if (existsSync(CONTENT)) renameSync(CONTENT, BACKUP);
mkdirSync(CONTENT, { recursive: true });
cpSync(join(ROOT, 'tests', 'fixtures', 'content'), CONTENT, { recursive: true });
copyFileSync(join(ROOT, 'tests', 'fixtures', 'snapshot', 'github-snapshot.json'), SNAPSHOT);

const env: Record<string, string> = {
  ...Object.fromEntries(Object.entries(process.env).filter(([, value]) => value !== undefined) as [string, string][]),
  SITE_PRESENTATION_MODE: 'content',
  SITE_GITHUB_ENABLED: 'true',
  // serve-dist.mjs serves dist/ at the root, independent of the deployment base.
  ASTRO_BASE: '',
};
delete env.BASE_URL;
delete env.SSR;

execFileSync(NODE, [ASTRO, 'sync', '--force'], { cwd: ROOT, env, stdio: 'inherit' });
execFileSync(NODE, [ASTRO, 'build'], { cwd: ROOT, env, stdio: 'inherit' });
console.log('[e2e] content-mode fixture build ready in dist/');

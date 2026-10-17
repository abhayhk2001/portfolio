import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, renameSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';

/**
 * E2E teardown: restores the authored content backup (or recreates an
 * empty content tree), removes the snapshot fixture, and rebuilds the
 * default skeleton output into dist/ so the repository is always left in
 * its shipped state.
 */
export default function teardown(): void {
  const ROOT = resolve(import.meta.dirname, '..', '..');
  const CONTENT = join(ROOT, 'src', 'content');
  const BACKUP = join(ROOT, '.e2e-content-backup');
  const SNAPSHOT = join(ROOT, 'src', 'data', 'github-snapshot.json');
  const NODE = process.execPath;
  const ASTRO = join(ROOT, 'node_modules', '.bin', 'astro');

  if (existsSync(CONTENT)) rmSync(CONTENT, { recursive: true, force: true });
  if (existsSync(BACKUP)) {
    renameSync(BACKUP, CONTENT);
  } else {
    for (const sub of ['projects', 'research', 'experience', 'profile']) {
      mkdirSync(join(CONTENT, sub), { recursive: true });
    }
  }
  if (existsSync(SNAPSHOT)) rmSync(SNAPSHOT);

  const env: Record<string, string> = {};
  for (const [key, value] of Object.entries(process.env)) {
    if (value !== undefined && key !== 'BASE_URL' && key !== 'SSR') env[key] = value;
  }

  execFileSync(NODE, [ASTRO, 'sync', '--force'], { cwd: ROOT, env, stdio: 'inherit' });
  execFileSync(NODE, [ASTRO, 'build'], { cwd: ROOT, env, stdio: 'inherit' });
  console.log('[e2e] restored skeleton build');
}

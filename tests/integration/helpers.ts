import { execFileSync } from 'node:child_process';
import {
  copyFileSync,
  cpSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
} from 'node:fs';
import { join, resolve } from 'node:path';

export const ROOT = resolve(import.meta.dirname, '..', '..');
if (process.env.PORTFOLIO_FIXTURE_WORKSPACE !== ROOT) {
  throw new Error('Run this suite with npm run test:integration to isolate fixture files');
}

export const CONTENT_DIR = join(ROOT, 'src', 'content');
export const SNAPSHOT_FILE = join(ROOT, 'src', 'data', 'github-snapshot.json');
export const FIXTURES_DIR = join(ROOT, 'tests', 'fixtures');
const NODE = process.execPath;
const ASTRO_BIN = join(ROOT, 'node_modules', '.bin', 'astro');
const TSX_BIN = join(ROOT, 'node_modules', '.bin', 'tsx');

export interface RunResult {
  ok: boolean;
  stdout: string;
}

/** Vitest-injected variables that must not leak into child Astro builds. */
const VITEST_ENV_VARS = new Set(['BASE_URL', 'SSR', 'MODE', 'NODE_ENV']);

function run(bin: string, args: string[], env: Record<string, string>): RunResult {
  const childEnv: Record<string, string> = {};
  for (const [key, value] of Object.entries(process.env)) {
    if (value !== undefined && !VITEST_ENV_VARS.has(key) && !key.startsWith('VITEST')) {
      childEnv[key] = value;
    }
  }
  Object.assign(childEnv, env);
  try {
    const stdout = execFileSync(NODE, [bin, ...args], {
      cwd: ROOT,
      env: childEnv,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    return { ok: true, stdout };
  } catch (error) {
    const failed = error as { stdout?: string; stderr?: string };
    return {
      ok: false,
      stdout: `${failed.stdout ?? ''}\n${failed.stderr ?? ''}`,
    };
  }
}

export function runAstroBuild(env: Record<string, string> = {}): RunResult {
  return run(ASTRO_BIN, ['build'], {
    SITE_PRESENTATION_MODE: 'skeleton',
    SITE_GITHUB_ENABLED: 'false',
    ASTRO_BASE: '',
    ASTRO_OUT_DIR: 'dist',
    ...env,
  });
}

export function runContentValidate(): RunResult {
  return run(TSX_BIN, [join(ROOT, 'scripts', 'validate-content.ts')], {});
}

export function runProjectNew(args: string[]): RunResult {
  return run(TSX_BIN, [join(ROOT, 'scripts', 'new-project.ts'), ...args], {});
}

/** Remove all authored content, the snapshot, and Astro's content cache. */
export function clearAuthoredContent(): void {
  rmSync(CONTENT_DIR, { recursive: true, force: true });
  mkdirSync(join(CONTENT_DIR, 'projects'), { recursive: true });
  mkdirSync(join(CONTENT_DIR, 'research'), { recursive: true });
  mkdirSync(join(CONTENT_DIR, 'experience'), { recursive: true });
  mkdirSync(join(CONTENT_DIR, 'profile'), { recursive: true });
  if (existsSync(SNAPSHOT_FILE)) rmSync(SNAPSHOT_FILE);
  // Emulate a fresh clone: the Astro content layer and Vite caches retain
  // state across builds (entry data, BASE_URL defines, emitted assets) and
  // can bleed between scenarios when directories or bases are swapped.
  rmSync(join(ROOT, '.astro'), { recursive: true, force: true });
  rmSync(join(ROOT, 'node_modules', '.astro'), { recursive: true, force: true });
  rmSync(join(ROOT, 'node_modules', '.vite'), { recursive: true, force: true });
  rmSync(join(ROOT, 'node_modules', '.vite-temp'), { recursive: true, force: true });
}

/** Copy a fixture directory into src/content (mirrors the collection layout). */
export function copyFixtureContent(fixture: string): void {
  clearAuthoredContent();
  cpSync(join(FIXTURES_DIR, fixture), CONTENT_DIR, { recursive: true });
}

export function installSnapshotFixture(): void {
  copyFileSync(join(FIXTURES_DIR, 'snapshot', 'github-snapshot.json'), SNAPSHOT_FILE);
}

export function removeSnapshot(): void {
  if (existsSync(SNAPSHOT_FILE)) rmSync(SNAPSHOT_FILE);
}

export function readDist(relativePath: string, outDir = 'dist'): string {
  return readFileSync(resolve(ROOT, outDir, relativePath), 'utf8');
}

export interface DistFile {
  relativePath: string;
  name: string;
}

/** Recursively list all files under an output directory. */
export function listDistFiles(outDir = 'dist'): DistFile[] {
  const result: DistFile[] = [];
  const base = resolve(ROOT, outDir);
  const walk = (dir: string): void => {
    if (!existsSync(dir)) return;
    for (const entry of readdirSync(dir)) {
      const full = join(dir, entry);
      if (statSync(full).isDirectory()) walk(full);
      else result.push({ relativePath: full.slice(base.length + 1), name: entry });
    }
  };
  walk(base);
  return result;
}

/** Files in the build output that are raster images (authored or processed). */
export function emittedImageFiles(outDir = 'dist'): string[] {
  return listDistFiles(outDir)
    .filter((file) => /\.(png|jpe?g|webp|avif|gif)$/i.test(file.name))
    .map((file) => file.relativePath);
}

export function emittedPdfFiles(outDir = 'dist'): string[] {
  return listDistFiles(outDir)
    .filter((file) => file.name.endsWith('.pdf'))
    .map((file) => file.relativePath);
}

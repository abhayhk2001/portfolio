import { spawn } from 'node:child_process';
import { once } from 'node:events';
import {
  copyFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, realpathSync, rmSync,
} from 'node:fs';
import { constants, tmpdir } from 'node:os';
import { join, relative, resolve, sep } from 'node:path';

const [suite, ...args] = process.argv.slice(2);
if (suite !== 'integration' && suite !== 'e2e') {
  throw new Error('Expected a fixture suite: integration or e2e');
}

const root = resolve(import.meta.dirname, '..');
const workspace = realpathSync(mkdtempSync(join(tmpdir(), 'portfolio-fixtures-')));
const excluded = new Set([
  'src/content',
  'src/data/github-snapshot.json',
  'src/data/github-snapshot.json.tmp',
  'node_modules/.astro',
  'node_modules/.vite',
  'node_modules/.vite-temp',
  'node_modules/.cache',
]);

let child;
let interrupted;
function interrupt(signal) {
  interrupted = signal;
  child?.kill(signal);
}

async function run(bin, args, env = process.env) {
  if (interrupted !== undefined) return 128 + constants.signals[interrupted];
  child = spawn(process.execPath, [join(workspace, 'node_modules', '.bin', bin), ...args], {
    cwd: workspace,
    env,
    stdio: 'inherit',
  });
  try {
    const [status, signal] = await once(child, 'exit');
    return interrupted === undefined && status !== null
      ? status
      : 128 + constants.signals[interrupted ?? signal];
  } finally {
    child = undefined;
  }
}

process.on('SIGINT', interrupt);
process.on('SIGTERM', interrupt);
try {
  for (const entry of [
    'src', 'public', 'scripts', 'templates', 'tests', 'node_modules',
    'package.json', 'package-lock.json', 'astro.config.mts',
    'tsconfig.json', 'tsconfig.scripts.json', 'vitest.integration.config.ts', 'playwright.config.ts',
  ]) {
    cpSync(join(root, entry), join(workspace, entry), {
      recursive: true,
      verbatimSymlinks: true,
      filter: (source) => !excluded.has(relative(root, source).split(sep).join('/')),
    });
  }

  if (suite === 'integration') {
    process.exitCode = await run('vitest', ['run', '--config', 'vitest.integration.config.ts', ...args], {
      ...process.env,
      PORTFOLIO_FIXTURE_WORKSPACE: workspace,
    });
  } else {
    cpSync(join(workspace, 'tests/fixtures/content'), join(workspace, 'src/content'), {
      recursive: true,
    });
    mkdirSync(join(workspace, 'src/data'), { recursive: true });
    copyFileSync(
      join(workspace, 'tests/fixtures/snapshot/github-snapshot.json'),
      join(workspace, 'src/data/github-snapshot.json'),
    );
    const env = {
      ...process.env,
      SITE_PRESENTATION_MODE: 'content',
      SITE_GITHUB_ENABLED: 'true',
      ASTRO_BASE: '',
      ASTRO_OUT_DIR: 'dist',
    };
    delete env.BASE_URL;
    delete env.SSR;
    process.exitCode = await run('astro', ['build'], env);
    if (process.exitCode === 0) {
      process.exitCode = await run('playwright', ['test', ...args]);
    }
  }
} finally {
  try {
    if (suite === 'e2e') {
      for (const entry of ['test-results', 'playwright-report']) {
        const path = join(workspace, entry);
        if (existsSync(path)) cpSync(path, join(root, entry), { recursive: true });
      }
    }
  } finally {
    rmSync(workspace, { recursive: true, force: true });
  }
}

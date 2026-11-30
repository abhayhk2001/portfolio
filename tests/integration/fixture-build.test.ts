/**
 * Fixture-driven integration tests.
 *
 * These prove the acceptance matrix end to end by building the real site
 * with temporary synthetic fixtures (tests/fixtures) and asserting on the
 * emitted HTML and assets. Every test deletes `src/content` and the GitHub
 * snapshot and does not restore them, so never run this suite in a checkout
 * that holds real authored content.
 */
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  CONTENT_DIR,
  clearAuthoredContent,
  copyFixtureContent,
  emittedImageFiles,
  emittedPdfFiles,
  installSnapshotFixture,
  readDist,
  removeSnapshot,
  runAstroBuild,
  runContentValidate,
  runProjectNew,
} from './helpers';

const FIXTURE_MARKERS = [
  'Alpha Pipeline',
  'Beta Tooling',
  'Gamma Draft',
  'Delta Archived',
  'Epsilon Demo',
  'Fixture Person',
  'Paper One',
  'Paper Draft',
  'Fixture Labs',
  'Fixture University',
  'Synthetic README introduction',
];

beforeAll(() => {
  clearAuthoredContent();
});

afterAll(() => {
  clearAuthoredContent();
  removeSnapshot();
  // Leave dist as the default skeleton build.
  runAstroBuild({});
});

describe('skeleton mode', () => {
  it('builds with populated fixtures yet shows no authored data and noindex', () => {
    copyFixtureContent('content');
    const result = runAstroBuild({});
    expect(result.ok, result.stdout).toBe(true);

    const index = readDist('index.html');
    expect(index).toContain('Skeleton preview');
    expect(index).toContain('<meta name="robots" content="noindex, nofollow">');
    expect(index).toContain('aria-hidden="true"');
    expect(index).not.toContain('og:image');
    for (const marker of FIXTURE_MARKERS) {
      expect(index, `must not leak "${marker}"`).not.toContain(marker);
    }

    const robots = readDist('robots.txt');
    expect(robots).toContain('Disallow: /');

    // No authored assets of any kind may be emitted in skeleton mode.
    expect(emittedImageFiles()).toEqual([]);
    expect(emittedPdfFiles()).toEqual([]);
  });

  it('never renders GitHub data even when the adapter flag is forced on', () => {
    copyFixtureContent('content');
    installSnapshotFixture();
    const result = runAstroBuild({ SITE_GITHUB_ENABLED: 'true' });
    expect(result.ok, result.stdout).toBe(true);

    const index = readDist('index.html');
    expect(index).toContain('calendar-placeholder');
    expect(index).not.toContain('GitHub contributions, ');
    expect(index).not.toContain('abhayhk2001/beta-tooling');
  });
});

describe('content mode with synthetic fixtures', () => {
  it('renders published records everywhere and never leaks drafts or archived records', () => {
    copyFixtureContent('content');
    const result = runAstroBuild({ SITE_PRESENTATION_MODE: 'content' });
    expect(result.ok, result.stdout).toBe(true);

    const index = readDist('index.html');
    expect(index).toContain('Fixture Person');
    expect(index).toContain('Synthetic README introduction');
    expect(index).toContain('Alpha Pipeline'); // pinned, featured 1
    expect(index).toContain('Beta Tooling'); // pinned, featured 2
    expect(index).not.toContain('Gamma Draft');
    expect(index).not.toContain('Delta Archived');
    expect(index).not.toContain('Paper Draft');
    expect(index).not.toContain('noindex');

    const projects = readDist('projects/index.html');
    expect(projects).toContain('Alpha Pipeline');
    expect(projects).toContain('Beta Tooling');
    expect(projects).toContain('Epsilon Demo');
    expect(projects).not.toContain('Gamma Draft');
    expect(projects).not.toContain('Delta Archived');
    expect(projects).toContain('data-project-filter');
    expect(projects).toContain('data-search="Alpha Pipeline');

    const research = readDist('research/index.html');
    expect(research).toContain('Paper One');
    expect(research).not.toContain('Paper Draft');

    const experience = readDist('experience/index.html');
    expect(experience).toContain('Fixture Labs');
    expect(experience).toContain('Fixture University');

    expect(index).toContain('<link rel="canonical" href="https://abhayhk2001.github.io/"');
    expect(index).toContain('<meta property="og:url" content="https://abhayhk2001.github.io/">');
    expect(index).toContain(
      '<meta property="og:image" content="https://abhayhk2001.github.io/og-image.png">',
    );
    expect(index).toContain('<meta name="twitter:card" content="summary_large_image">');
    expect(emittedImageFiles()).toContain('og-image.png');

    const robots = readDist('robots.txt');
    expect(robots).toContain('Allow: /');
    expect(robots).toContain('Sitemap:');
  });

  it('publishes, archives, and reorders records by editing files and rebuilding (no code changes)', () => {
    copyFixtureContent('content');

    // Publish the draft.
    const gammaPath = join(CONTENT_DIR, 'projects', 'gamma-draft.md');
    writeFileSync(
      gammaPath,
      readFileSync(gammaPath, 'utf8')
        .replace('publication: draft', 'publication: published')
        .replace('technologies: []', 'technologies: ["Python"]'),
    );
    // Archive epsilon.
    const epsilonPath = join(CONTENT_DIR, 'projects', 'epsilon-demo.md');
    writeFileSync(
      epsilonPath,
      readFileSync(epsilonPath, 'utf8').replace('publication: published', 'publication: archived'),
    );
    // Swap the pinned order by swapping featuredOrder values.
    const alphaPath = join(CONTENT_DIR, 'projects', 'alpha-pipeline.md');
    const betaPath = join(CONTENT_DIR, 'projects', 'beta-tooling.md');
    writeFileSync(
      alphaPath,
      readFileSync(alphaPath, 'utf8').replace('featuredOrder: 1', 'featuredOrder: 2'),
    );
    writeFileSync(
      betaPath,
      readFileSync(betaPath, 'utf8').replace('featuredOrder: 2', 'featuredOrder: 1'),
    );

    const result = runAstroBuild({ SITE_PRESENTATION_MODE: 'content' });
    expect(result.ok, result.stdout).toBe(true);

    const index = readDist('index.html');
    // The published draft appears in the Projects listing (it is not pinned,
    // so the Overview does not show it), and the pinned order was swapped.
    expect(index.indexOf('Beta Tooling')).toBeLessThan(index.indexOf('Alpha Pipeline'));

    const projects = readDist('projects/index.html');
    expect(projects).toContain('Gamma Draft');
    expect(projects).not.toContain('Epsilon Demo'); // archived record gone
  });

  it('emits only assets used by published content; draft assets are never emitted', () => {
    copyFixtureContent('content');
    const first = runAstroBuild({ SITE_PRESENTATION_MODE: 'content' });
    expect(first.ok, first.stdout).toBe(true);
    const withDraftCover = [...emittedImageFiles()].sort();
    expect(withDraftCover.length).toBeGreaterThan(0); // published cover + avatar emitted
    expect(readDist('index.html')).toContain('Download CV'); // CV asset served for the published profile

    // Removing the draft's cover reference must not change the emitted set.
    const gammaPath = join(CONTENT_DIR, 'projects', 'gamma-draft.md');
    writeFileSync(
      gammaPath,
      readFileSync(gammaPath, 'utf8')
        .replace('cover: ./draft-cover.png\n', '')
        .replace('coverAlt: "Draft fixture cover that must never be emitted."\n', ''),
    );
    const second = runAstroBuild({ SITE_PRESENTATION_MODE: 'content' });
    expect(second.ok, second.stdout).toBe(true);
    expect([...emittedImageFiles()].sort()).toEqual(withDraftCover);

    // A content build containing ONLY draft records emits no authored
    // assets: the only raster image is the generic social preview.
    copyFixtureContent('draft-only');
    const third = runAstroBuild({ SITE_PRESENTATION_MODE: 'content' });
    expect(third.ok, third.stdout).toBe(true);
    expect(emittedImageFiles()).toEqual(['og-image.png']);
    expect(emittedPdfFiles()).toEqual([]);
    expect(readDist('index.html')).not.toContain('Gamma Draft');
    expect(readDist('index.html')).not.toContain('Download CV');
  });

  it('renders the contribution calendar and repository metrics only from a valid snapshot', () => {
    copyFixtureContent('content');
    installSnapshotFixture();
    const result = runAstroBuild({
      SITE_PRESENTATION_MODE: 'content',
      SITE_GITHUB_ENABLED: 'true',
    });
    expect(result.ok, result.stdout).toBe(true);

    const index = readDist('index.html');
    expect(index).toContain('GitHub contributions, ');
    expect(index).toContain('calendar__day--level-');
    expect(index).toContain('Daily data table');
    expect(index).toContain('abhayhk2001/beta-tooling'); // verified repo metrics joined

    // With the snapshot missing, the same build shows an honest absence.
    removeSnapshot();
    const second = runAstroBuild({
      SITE_PRESENTATION_MODE: 'content',
      SITE_GITHUB_ENABLED: 'true',
    });
    expect(second.ok, second.stdout).toBe(true);
    const withoutSnapshot = readDist('index.html');
    expect(withoutSnapshot).toContain('No valid GitHub snapshot is available');
    expect(withoutSnapshot).not.toContain('abhayhk2001/beta-tooling');
  });

  it('supports both root and repository-subpath bases with correct links', () => {
    copyFixtureContent('content');
    const outDir = mkdtempSync(join(tmpdir(), 'portfolio-dist-'));
    try {
      const subpath = runAstroBuild({
        SITE_PRESENTATION_MODE: 'content',
        ASTRO_BASE: '/portfolio/',
        ASTRO_OUT_DIR: outDir,
      });
      expect(subpath.ok, subpath.stdout).toBe(true);

      const index = readDist('index.html', outDir);
      expect(index).toContain('href="/portfolio/projects/"');
      expect(index).not.toContain('href="/projects/"');
      expect(index).toContain('href="/portfolio/"');
      expect(index).toContain(
        '<link rel="canonical" href="https://abhayhk2001.github.io/portfolio/"',
      );
      expect(index).toContain(
        '<meta property="og:image" content="https://abhayhk2001.github.io/portfolio/og-image.png">',
      );

      const notFound = readDist('404.html', outDir);
      expect(notFound).toContain('href="/portfolio/"');
    } finally {
      rmSync(outDir, { recursive: true, force: true });
    }

    // Root build keeps root-relative links.
    const root = runAstroBuild({ SITE_PRESENTATION_MODE: 'content' });
    expect(root.ok, root.stdout).toBe(true);
    const rootIndex = readDist('index.html');
    expect(rootIndex).toContain('href="/projects/"');
    expect(rootIndex).not.toContain('href="/portfolio/');
  });

  it('ships the daily data table as the no-JS text alternative and static card markup', () => {
    copyFixtureContent('content');
    installSnapshotFixture();
    const result = runAstroBuild({
      SITE_PRESENTATION_MODE: 'content',
      SITE_GITHUB_ENABLED: 'true',
    });
    expect(result.ok, result.stdout).toBe(true);

    const index = readDist('index.html');
    expect(index).toContain('<summary>Daily data table (text alternative)</summary>');

    // All published cards exist in the initial HTML before any script runs.
    const projects = readDist('projects/index.html');
    const cardCount = (projects.match(/class="project-card"/g) ?? []).length;
    expect(cardCount).toBe(3);
  });
});

describe('content validation success', () => {
  it('accepts the valid content fixture, including a profile cvFile PDF', () => {
    copyFixtureContent('content');
    const result = runContentValidate();
    expect(result.ok, result.stdout).toBe(true);
  });
});

describe('content validation failures', () => {
  const cases: { fixture: string; fragment: string }[] = [
    { fixture: 'invalid/dup-featured-order', fragment: 'duplicates' },
    { fixture: 'invalid/dangling-ref', fragment: 'does not match any project' },
    { fixture: 'invalid/bad-url', fragment: 'links.0.url' },
    { fixture: 'invalid/bad-date', fragment: 'updatedAt' },
    { fixture: 'invalid/bad-task-status', fragment: 'status' },
  ];

  for (const { fixture, fragment } of cases) {
    it(`rejects ${fixture} via content:validate`, () => {
      copyFixtureContent(fixture);
      const result = runContentValidate();
      expect(result.ok, `expected failure for ${fixture}`).toBe(false);
      expect(result.stdout).toContain(fragment);
    });
  }

  it('fails the Astro build in content mode when authored content is schema-invalid', () => {
    copyFixtureContent('invalid/bad-date');
    const result = runAstroBuild({ SITE_PRESENTATION_MODE: 'content' });
    expect(result.ok).toBe(false);
    expect(result.stdout).toContain('updatedAt');
  });
});

describe('project:new script', () => {
  it('creates a valid draft record, refuses overwrites and invalid slugs', () => {
    clearAuthoredContent();

    const created = runProjectNew(['demo-project']);
    expect(created.ok, created.stdout).toBe(true);
    expect(readFileSync(join(CONTENT_DIR, 'projects', 'demo-project.md'), 'utf8')).toContain(
      'publication: draft',
    );

    const duplicated = runProjectNew(['demo-project']);
    expect(duplicated.ok).toBe(false);
    expect(duplicated.stdout).toContain('already exists');

    const invalid = runProjectNew(['Bad Slug!']);
    expect(invalid.ok).toBe(false);
    expect(invalid.stdout).toContain('Invalid slug');

    // The generated draft validates cleanly.
    const validation = runContentValidate();
    expect(validation.ok, validation.stdout).toBe(true);
    expect(validation.stdout).toContain('1 project(s)');
  });
});

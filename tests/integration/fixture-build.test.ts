/**
 * Fixture-driven integration tests.
 *
 * These prove the acceptance matrix end to end by building the real site
 * with temporary synthetic fixtures (tests/fixtures) and asserting on the
 * emitted HTML and assets in the disposable fixture workspace.
 */
import { mkdirSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  CONTENT_DIR,
  ROOT,
  SNAPSHOT_FILE,
  clearAuthoredContent,
  copyFixtureContent,
  emittedImageFiles,
  emittedPdfFiles,
  installSnapshotFixture,
  listDistFiles,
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
  'Paper with Archived Project',
  'Paper Draft',
  'Fixture Labs',
  'Fixture University',
  'Fixture Draft Employer',
  'Fixture Archived Employer',
  'Synthetic role brief',
  'Synthetic README introduction',
];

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
    const experience = readDist('experience/index.html');
    for (const marker of FIXTURE_MARKERS) {
      expect(index, `must not leak "${marker}"`).not.toContain(marker);
      expect(experience, `must not leak "${marker}"`).not.toContain(marker);
    }
    expect(experience).toContain('roles and education');
    const paths = listDistFiles().map((file) => file.relativePath);
    expect(paths.filter((path) => path.startsWith('experience/'))).toEqual(['experience/index.html']);
    expect(readDist('sitemap.xml')).not.toMatch(/\/experience\/[^<]+/);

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
    expect(research).toContain('Paper with Archived Project');
    expect(research).toContain('href="/projects/#project-alpha-pipeline"');
    expect(research).not.toContain('#project-delta-archived');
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
    expect(projects).toContain('href="/projects/?source=alpha#project-alpha-pipeline"');
    expect(projects).not.toContain('Epsilon Demo'); // archived record gone
  });

  it('emits only assets used by published content', () => {
    copyFixtureContent('content');
    const first = runAstroBuild({ SITE_PRESENTATION_MODE: 'content' });
    expect(first.ok, first.stdout).toBe(true);
    const withUnpublishedCovers = emittedImageFiles().sort();
    expect(withUnpublishedCovers.length).toBeGreaterThan(1); // cover and avatar alongside generic preview

    for (const project of ['gamma-draft', 'delta-archived']) {
      const file = join(CONTENT_DIR, 'projects', `${project}.md`);
      writeFileSync(file, readFileSync(file, 'utf8').replace(/^cover(?:Alt)?: .*\n/gm, ''));
    }
    const profile = join(CONTENT_DIR, 'profile/profile.yaml');
    writeFileSync(profile, readFileSync(profile, 'utf8').replace(/^cvFile: .*\n/m, ''));
    const second = runAstroBuild({ SITE_PRESENTATION_MODE: 'content' });
    expect(second.ok, second.stdout).toBe(true);
    expect(emittedImageFiles().sort()).toEqual(withUnpublishedCovers);
    expect(emittedPdfFiles()).toEqual([]);
    expect(readDist('index.html')).not.toContain('Download CV');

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

    const snapshot = JSON.parse(readFileSync(SNAPSHOT_FILE, 'utf8'));
    snapshot.username = snapshot.username.toUpperCase();
    writeFileSync(SNAPSHOT_FILE, JSON.stringify(snapshot));
    for (const scenario of ['mismatched', 'missing']) {
      if (scenario === 'missing') removeSnapshot();
      const build = runAstroBuild({
        SITE_PRESENTATION_MODE: 'content',
        SITE_GITHUB_ENABLED: 'true',
      });
      expect(build.ok, build.stdout).toBe(true);
      const index = readDist('index.html');
      expect(index).toContain('No valid GitHub snapshot is available');
      expect(index).not.toContain('GitHub contributions, ');
      expect(index).not.toContain('abhayhk2001/beta-tooling');
      expect(readDist('projects/index.html')).not.toContain('project-card__metrics');
    }
  });

  it.each(['', '/portfolio'])('emits the latest job, detail pages, and CV bytes at the %s/ base', (base) => {
    copyFixtureContent('content');
    const educationPath = join(CONTENT_DIR, 'experience', 'edu-one.yaml');
    writeFileSync(
      educationPath,
      readFileSync(educationPath, 'utf8')
        .replace('2022-08-01', '2024-09-01')
        .replace('2024-05-31', '2026-05-31'),
    );
    writeFileSync(join(CONTENT_DIR, 'experience', 'role-earlier.yaml'), [
      'kind: role',
      'organization: Fixture Earlier Employer',
      'title: Engineer',
      'startDate: "2021-01-01"',
      'summary: [Synthetic earlier role.]',
      'publication: published',
    ].join('\n'));
    const result = runAstroBuild({
      SITE_PRESENTATION_MODE: 'content',
      ASTRO_BASE: base === '' ? '' : `${base}/`,
      TZ: 'America/Chicago',
    });
    expect(result.ok, result.stdout).toBe(true);
    const index = readDist('index.html');
    expect(index).toContain(`href="${base}/projects/"`);
    expect(index).toContain(`href="${base}/"`);
    expect(index).toContain(
      `<link rel="canonical" href="https://abhayhk2001.github.io${base}/"`,
    );
    expect(index).toContain(
      `<meta property="og:image" content="https://abhayhk2001.github.io${base}/og-image.png">`,
    );
    expect(index).toContain(`href="${base}/research/?source=profile#research-list-heading"`);
    expect(index).toContain('href="https://github.com/fixture-person"');
    expect(readDist('404.html')).toContain(`href="${base}/"`);

    const projects = readDist('projects/index.html');
    const alphaLink = `href="${base}/projects/?source=alpha#project-alpha-pipeline"`;
    expect(projects.split(alphaLink)).toHaveLength(3); // title and action
    expect(projects).toContain('href="//example.com/alpha-docs"');

    const experience = readDist('experience/index.html');
    const role = readDist('experience/role-one/index.html');
    const education = readDist('experience/edu-one/index.html');
    const sitemap = readDist('sitemap.xml');
    const experienceLink = `href="${base}/projects/?source=experience#project-alpha-pipeline"`;
    const experienceSlugs = ['edu-one', 'role-one', 'role-earlier'];
    for (const slug of experienceSlugs) {
      const path = `${base}/experience/${slug}/`;
      expect(sitemap).toContain(`<loc>https://abhayhk2001.github.io${path}</loc>`);
    }
    const detailHref = /href="[^"\s]*\/experience\/[^/"\s]+\/"/g;
    expect(experience.match(detailHref)).toEqual(
      experienceSlugs.map((slug) => `href="${base}/experience/${slug}/"`),
    );
    expect(index.match(detailHref)).toEqual([`href="${base}/experience/role-one/"`]);
    expect(index).toMatch(/>\s*Latest\s*</);
    expect(index).toMatch(/<p\b[^>]*>Synthetic role brief for the Experience index\.<\/p>/);
    expect(index).toMatch(new RegExp(`href="${base}/experience/">\\s*See full history\\s*</a>`));
    expect(experience).toContain('Synthetic role brief for the Experience index.');
    expect(experience).toContain('Synthetic education fixture.');
    for (const accomplishment of [
      'Built synthetic fixture systems for integration tests.',
      'Measured fixture throughput against a baseline.',
    ]) {
      expect(role).toContain(`<li>${accomplishment}</li>`);
      expect(experience).not.toContain(accomplishment);
      expect(index).not.toContain(accomplishment);
    }
    expect(index).not.toContain('Engineering Intern');
    expect(index).not.toContain(experienceLink);
    expect(experience).not.toContain(experienceLink);
    expect(role).toContain(experienceLink);
    expect(role).toContain('Springfield, IL');
    expect(education).toContain('<li>Synthetic education fixture.</li>');
    for (const detail of [role, education]) {
      expect(detail.match(/<nav[^>]+aria-label="Breadcrumb"[^>]*>(.*?)<\/nav>/s)?.[1])
        .toContain(`href="${base}/experience/"`);
    }
    for (const page of [index, experience, role]) {
      expect(page).toMatch(/Jun 2024\s+– present/);
    }
    const paths = listDistFiles().map((file) => file.relativePath);
    for (const [slug, marker] of [
      ['role-draft', 'Fixture Draft Employer'],
      ['role-archived', 'Fixture Archived Employer'],
    ]) {
      expect(index).not.toContain(marker);
      expect(experience).not.toContain(marker);
      expect(paths).not.toContain(`experience/${slug}/index.html`);
      expect(sitemap).not.toContain(`/experience/${slug}/`);
    }

    for (const page of [
      'index.html', 'projects/index.html', 'research/index.html', 'experience/index.html',
      'experience/role-one/index.html',
    ]) {
      expect(readDist(page)).toContain(`href="${base}/cv.pdf"`);
    }
    expect(emittedPdfFiles()).toEqual(['cv.pdf']);
    const cv = readFileSync(join(CONTENT_DIR, 'profile/documents/cv.pdf'));
    expect(cv.length).toBeGreaterThan(4096);
    expect(readFileSync(join(ROOT, 'dist/cv.pdf')).equals(cv)).toBe(true);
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
    const profile = join(CONTENT_DIR, 'profile/profile.yaml');
    writeFileSync(profile, readFileSync(profile, 'utf8').replace('./documents/cv.pdf', 'documents/cv.pdf'));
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

  it('rejects invalid experience filenames and nested experience records', () => {
    copyFixtureContent('content');
    const directory = join(CONTENT_DIR, 'experience');
    const record = readFileSync(join(directory, 'role-one.yaml'));
    mkdirSync(join(directory, 'nested'));
    writeFileSync(join(directory, 'Bad_Slug.yaml'), record);
    writeFileSync(join(directory, 'nested/valid-slug.yaml'), record);

    const result = runContentValidate();
    expect(result.ok).toBe(false);
    expect(result.stdout).toContain('slug "Bad_Slug" is invalid');
    expect(result.stdout).toContain('slug "nested/valid-slug" is invalid');
  });

  it('fails the Astro build in content mode when authored content is schema-invalid', () => {
    copyFixtureContent('invalid/bad-date');
    const result = runAstroBuild({ SITE_PRESENTATION_MODE: 'content' });
    expect(result.ok).toBe(false);
    expect(result.stdout).toContain('updatedAt');
  });

  it.each([
    './missing.pdf',
    '../outside.pdf',
    './redirect.pdf',
    './redirect-dir/outside.pdf',
    './folder.pdf',
    './avatar.png',
  ])('rejects an unavailable or unsafe cvFile (%s) in validation and the content build', (reference) => {
    copyFixtureContent('content');
    const profile = join(CONTENT_DIR, 'profile/profile.yaml');
    writeFileSync(profile, readFileSync(profile, 'utf8').replace('./documents/cv.pdf', reference));
    writeFileSync(join(CONTENT_DIR, 'outside.pdf'), 'Synthetic out-of-directory data');
    symlinkSync('../outside.pdf', join(CONTENT_DIR, 'profile/redirect.pdf'));
    symlinkSync('..', join(CONTENT_DIR, 'profile/redirect-dir'), 'dir');
    mkdirSync(join(CONTENT_DIR, 'profile/folder.pdf'));

    for (const result of [runContentValidate(), runAstroBuild({ SITE_PRESENTATION_MODE: 'content' })]) {
      expect(result.ok).toBe(false);
      expect(result.stdout).toContain('cvFile');
      expect(result.stdout).toContain(reference);
    }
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

/**
 * Site configuration — the single source of truth for presentation mode,
 * future GitHub integration, and deployment (base path / origin) settings.
 *
 * This file is imported by both `astro.config.mts` (build) and application
 * code, so keep it free of any Astro-specific imports.
 */

export type PresentationMode = 'skeleton' | 'content';

export interface GitHubConfig {
  /** Master switch. The adapter is prepared but disabled by default. */
  enabled: boolean;
  /**
   * GitHub username used for future snapshot synchronization.
   * Stored as configuration only; never rendered in skeleton mode.
   */
  username: string;
  /**
   * Repository allowlist (owner/name) for repository metadata snapshots.
   * Empty until real project selections are made.
   */
  repositories: string[];
  /** Environment variable that provides the token for `npm run github:sync`. */
  tokenEnv: string;
  /** Number of contribution weeks requested from the GraphQL API. */
  contributionWeeks: number;
}

export interface DeploymentConfig {
  /**
   * Canonical origin. https://abhayhk2001.github.io for a user-site
   * repository, or the same origin for a project repository.
   */
  origin: string;
  /**
   * Base path for GitHub Pages.
   * - User-site repository (abhayhk2001.github.io): ''
   * - Project repository: '/<repository-name>/'
   */
  base: string;
}

export interface SiteConfig {
  presentationMode: PresentationMode;
  github: GitHubConfig;
  deployment: DeploymentConfig;
}

export const siteConfig: SiteConfig = {
  presentationMode: 'skeleton',
  github: {
    enabled: false,
    username: 'abhayhk2001',
    repositories: [],
    tokenEnv: 'GITHUB_TOKEN',
    contributionWeeks: 52,
  },
  deployment: {
    origin: 'https://abhayhk2001.github.io',
    base: '',
  },
};

/**
 * Resolve the effective presentation mode. `SITE_PRESENTATION_MODE` is a
 * test-only override used by the fixture integration tests; the canonical
 * switch is the `presentationMode` value above (see docs/content-authoring.md).
 */
export function resolvePresentationMode(
  env: { SITE_PRESENTATION_MODE?: string } = process.env,
): PresentationMode {
  const override = env.SITE_PRESENTATION_MODE;
  if (override === 'skeleton' || override === 'content') return override;
  return siteConfig.presentationMode;
}

/** Resolve the effective base path. `ASTRO_BASE` is a test-only override. */
export function resolveBase(env: { ASTRO_BASE?: string } = process.env): string {
  const override = env.ASTRO_BASE;
  if (override !== undefined) return override;
  return siteConfig.deployment.base;
}

/** Resolve the effective output directory. `ASTRO_OUT_DIR` is a test-only override. */
export function resolveOutDir(env: { ASTRO_OUT_DIR?: string } = process.env): string {
  const override = env.ASTRO_OUT_DIR;
  if (override !== undefined) return override;
  return 'dist';
}

/** Resolve the effective GitHub toggle. `SITE_GITHUB_ENABLED` is a test-only override. */
export function resolveGitHubEnabled(env: { SITE_GITHUB_ENABLED?: string } = process.env): boolean {
  const override = env.SITE_GITHUB_ENABLED;
  if (override === 'true') return true;
  if (override === 'false') return false;
  return siteConfig.github.enabled;
}

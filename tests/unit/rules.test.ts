import { describe, expect, it } from 'vitest';
import {
  checkFeaturedRules,
  checkProjectReferences,
  checkPublishReadiness,
  checkSlugFormat,
  MAX_FEATURED,
  type RuleProject,
} from '../../src/lib/content/rules';

function project(overrides: Partial<RuleProject> & { slug: string }): RuleProject {
  return {
    publication: 'published',
    featured: false,
    featuredOrder: undefined,
    ...overrides,
  };
}

describe('checkFeaturedRules', () => {
  it('accepts a valid featured set', () => {
    const projects = [
      project({ slug: 'a', featured: true, featuredOrder: 1 }),
      project({ slug: 'b', featured: true, featuredOrder: 2 }),
    ];
    expect(checkFeaturedRules(projects)).toEqual([]);
  });

  it('rejects featured without featuredOrder', () => {
    expect(checkFeaturedRules([project({ slug: 'a', featured: true })])).toHaveLength(1);
  });

  it('rejects featuredOrder without featured', () => {
    expect(
      checkFeaturedRules([project({ slug: 'a', featured: false, featuredOrder: 1 })]),
    ).toHaveLength(1);
  });

  it('rejects duplicate featuredOrder values across any records', () => {
    const projects = [
      project({ slug: 'a', featured: true, featuredOrder: 2 }),
      project({ slug: 'b', featured: true, featuredOrder: 2 }),
    ];
    const errors = checkFeaturedRules(projects);
    expect(errors.some((error) => error.includes('duplicates'))).toBe(true);
  });

  it('rejects duplicate featuredOrder even when one record is a draft', () => {
    const projects = [
      project({ slug: 'a', featured: true, featuredOrder: 3, publication: 'draft' }),
      project({ slug: 'b', featured: true, featuredOrder: 3 }),
    ];
    expect(checkFeaturedRules(projects).some((error) => error.includes('duplicates'))).toBe(true);
  });

  it('rejects more than the maximum published featured records', () => {
    const projects = Array.from({ length: MAX_FEATURED + 1 }, (_, index) =>
      project({ slug: `p-${index}`, featured: true, featuredOrder: index + 1 }),
    );
    expect(checkFeaturedRules(projects).some((error) => error.includes('at most'))).toBe(true);
  });
});

describe('checkProjectReferences', () => {
  const projects = [project({ slug: 'real-project' })];

  it('accepts an existing reference', () => {
    expect(checkProjectReferences(projects, [{ slug: 'paper', projectSlug: 'real-project' }])).toEqual(
      [],
    );
  });

  it('rejects a dangling reference', () => {
    const errors = checkProjectReferences(projects, [
      { slug: 'paper', projectSlug: 'missing-project' },
    ]);
    expect(errors.some((error) => error.includes('does not match any project'))).toBe(true);
  });

  it('ignores research without a project reference', () => {
    expect(checkProjectReferences(projects, [{ slug: 'paper', projectSlug: undefined }])).toEqual([]);
  });
});

describe('checkSlugFormat', () => {
  it('accepts valid slugs', () => {
    expect(checkSlugFormat(['my-project', 'a1-b2', 'single'])).toEqual([]);
  });

  it('rejects uppercase, spaces, underscores, and double hyphens', () => {
    expect(checkSlugFormat(['MyProject'])).toHaveLength(1);
    expect(checkSlugFormat(['my project'])).toHaveLength(1);
    expect(checkSlugFormat(['my_project'])).toHaveLength(1);
    expect(checkSlugFormat(['my--project'])).toHaveLength(1);
  });

  it('rejects a nested experience path as a slug', () => {
    expect(checkSlugFormat(['roles/systems-engineer'])).toHaveLength(1);
  });
});

describe('checkPublishReadiness', () => {
  it('requires at least one technology for published records', () => {
    const errors = checkPublishReadiness([
      { slug: 'a', publication: 'published', technologies: [] },
    ]);
    expect(errors).toHaveLength(1);
  });

  it('allows drafts without technologies', () => {
    expect(checkPublishReadiness([{ slug: 'a', publication: 'draft', technologies: [] }])).toEqual(
      [],
    );
  });
});

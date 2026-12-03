import { describe, expect, it } from 'vitest';
import {
  primaryLink,
  selectFeatured,
  selectPublishedExperience,
  selectPublishedProjects,
  selectPublishedResearch,
  sortProjects,
  type ProjectEntryLike,
} from '../../src/lib/content/views';

function entry(
  slug: string,
  data: Partial<ProjectEntryLike['data']> = {},
): ProjectEntryLike {
  return {
    slug,
    data: {
      title: `Title ${slug}`,
      summary: `Summary for ${slug}`,
      category: 'software',
      technologies: ['TypeScript'],
      publication: 'published',
      lifecycle: 'planned',
      featured: false,
      featuredOrder: undefined,
      sortOrder: 1000,
      updatedAt: new Date('2026-01-01'),
      links: [],
      repository: undefined,
      supportedOutcome: undefined,
      cover: undefined,
      coverAlt: undefined,
      tasks: [],
      detailReady: false,
      ...data,
    },
  };
}

describe('selectPublishedProjects / sortProjects', () => {
  it('excludes draft and archived records', () => {
    const projects = selectPublishedProjects([
      entry('published'),
      entry('draft', { publication: 'draft' }),
      entry('archived', { publication: 'archived' }),
    ]);
    expect(projects.map((project) => project.slug)).toEqual(['published']);
  });

  it('sorts deterministically by sortOrder, then title, then slug', () => {
    const projects = selectPublishedProjects([
      entry('c', { sortOrder: 10, title: 'Beta' }),
      entry('a', { sortOrder: 10, title: 'Alpha' }),
      entry('b', { sortOrder: 5, title: 'Zulu' }),
    ]);
    expect(projects.map((project) => project.slug)).toEqual(['b', 'a', 'c']);
  });
});

describe('selectFeatured', () => {
  it('returns published featured records ordered by featuredOrder', () => {
    const featured = selectFeatured([
      ...selectPublishedProjects([
        entry('first', { featured: true, featuredOrder: 2, sortOrder: 5 }),
        entry('second', { featured: true, featuredOrder: 1, sortOrder: 500 }),
        entry('not-featured', { sortOrder: 1 }),
        entry('draft-featured', { featured: true, featuredOrder: 3, publication: 'draft' }),
      ]),
    ]);
    expect(featured.map((project) => project.slug)).toEqual(['second', 'first']);
  });
});

describe('primaryLink', () => {
  it('prefers code, then paper, then demo links', () => {
    const withLinks = (kinds: ('code' | 'paper' | 'demo')[]) => {
      const first = selectPublishedProjects([
        entry('p', {
          links: kinds.map((kind) => ({ kind, label: kind, url: `https://example.com/${kind}` })),
        }),
      ])[0];
      if (first === undefined) throw new Error('expected a project');
      return first;
    };

    expect(primaryLink(withLinks(['paper', 'demo']))?.kind).toBe('paper');
    expect(primaryLink(withLinks(['demo', 'code']))?.kind).toBe('code');
  });

  it('returns undefined without evidence links (no fabricated destination)', () => {
    const first = selectPublishedProjects([entry('p')])[0];
    if (first === undefined) throw new Error('expected a project');
    expect(primaryLink(first)).toBeUndefined();
  });
});

describe('research and experience selection', () => {
  it('sorts research newest first, then title', () => {
    const research = selectPublishedResearch([
      { slug: 'a', data: { title: 'Alpha paper', year: 2024, authors: ['A'], status: 'published', publication: 'published', venue: undefined, doi: undefined, paperUrl: undefined, codeUrl: undefined, projectSlug: undefined, summary: undefined } },
      { slug: 'b', data: { title: 'Beta paper', year: 2026, authors: ['B'], status: 'preprint', publication: 'published', venue: undefined, doi: undefined, paperUrl: undefined, codeUrl: undefined, projectSlug: undefined, summary: undefined } },
      { slug: 'c', data: { title: 'Gamma paper', year: 2026, authors: ['C'], status: 'in-progress', publication: 'draft', venue: undefined, doi: undefined, paperUrl: undefined, codeUrl: undefined, projectSlug: undefined, summary: undefined } },
    ]);
    expect(research.map((entry) => entry.slug)).toEqual(['b', 'a']);
  });

  it('sorts experience by most recent start date and uses the first summary as a fallback', () => {
    const experience = selectPublishedExperience([
      { slug: 'old', data: { kind: 'role', organization: 'OldCo', title: 'Engineer', startDate: new Date('2019-01-01'), summary: ['First bullet', 'Second bullet'], links: [], publication: 'published' } },
      { slug: 'new', data: { kind: 'role', organization: 'NewCo', title: 'Engineer', startDate: new Date('2024-06-01'), brief: 'Authored brief', summary: ['Another bullet'], links: [], publication: 'published' } },
    ]);
    expect(experience.map((entry) => entry.slug)).toEqual(['new', 'old']);
    expect(experience.map((entry) => entry.brief)).toEqual(['Authored brief', 'First bullet']);
  });
});

describe('sortProjects stability', () => {
  it('is a pure function (does not mutate input)', () => {
    const input = selectPublishedProjects([entry('a'), entry('b', { sortOrder: 1 })]);
    const before = input.map((project) => project.slug);
    sortProjects(input);
    expect(input.map((project) => project.slug)).toEqual(before);
  });
});

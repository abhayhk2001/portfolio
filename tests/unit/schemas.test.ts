import { describe, expect, it } from 'vitest';
import {
  experienceDataSchema,
  linkSchema,
  projectDataSchema,
  researchDataSchema,
  taskSchema,
} from '../../src/lib/content/schemas';

describe('linkSchema', () => {
  it('accepts absolute https URLs and site-relative paths', () => {
    expect(linkSchema.safeParse({ kind: 'code', label: 'Code', url: 'https://github.com/x/y' }).success).toBe(true);
    expect(linkSchema.safeParse({ kind: 'cv', label: 'CV', url: '/cv.pdf' }).success).toBe(false); // cv is not a kind
    expect(linkSchema.safeParse({ kind: 'other', label: 'Thing', url: '/docs/' }).success).toBe(true);
  });

  it('rejects relative paths that are not site-rooted', () => {
    expect(linkSchema.safeParse({ kind: 'other', label: 'Thing', url: './cv.pdf' }).success).toBe(false);
  });

  it('rejects unknown kinds and non-URL strings', () => {
    expect(linkSchema.safeParse({ kind: 'nope', label: 'X', url: 'https://a.b/c' }).success).toBe(false);
    expect(linkSchema.safeParse({ kind: 'other', label: 'X', url: 'not a url' }).success).toBe(false);
  });
});

describe('projectDataSchema', () => {
  const base = {
    title: 'Example',
    summary: 'Example summary.',
    category: 'software',
    technologies: ['TypeScript'],
    publication: 'published',
    lifecycle: 'active',
    updatedAt: '2026-01-01',
  };

  it('applies defaults for publication, lifecycle, featured, sortOrder, links, tasks', () => {
    const parsed = projectDataSchema.parse(base);
    expect(parsed.publication).toBe('published');
    expect(parsed.lifecycle).toBe('active');
    expect(parsed.featured).toBe(false);
    expect(parsed.sortOrder).toBe(1000);
    expect(parsed.links).toEqual([]);
    expect(parsed.tasks).toEqual([]);
    expect(parsed.detailReady).toBe(false);
  });

  it('rejects invalid lifecycle and publication values', () => {
    expect(projectDataSchema.safeParse({ ...base, lifecycle: 'finished' }).success).toBe(false);
    expect(projectDataSchema.safeParse({ ...base, publication: 'hidden' }).success).toBe(false);
  });

  it('rejects invalid dates', () => {
    expect(projectDataSchema.safeParse({ ...base, updatedAt: 'not-a-date' }).success).toBe(false);
  });

  it('rejects more than three technologies', () => {
    expect(
      projectDataSchema.safeParse({ ...base, technologies: ['a', 'b', 'c', 'd'] }).success,
    ).toBe(false);
  });

  it('rejects invalid repository identifiers', () => {
    expect(projectDataSchema.safeParse({ ...base, repository: 'not-a-repo' }).success).toBe(false);
    expect(projectDataSchema.safeParse({ ...base, repository: 'owner/repo' }).success).toBe(true);
  });
});

describe('taskSchema', () => {
  it('accepts only backlog/in-progress/done statuses', () => {
    expect(taskSchema.safeParse({ title: 'Task', status: 'backlog' }).success).toBe(true);
    expect(taskSchema.safeParse({ title: 'Task', status: 'in-progress' }).success).toBe(true);
    expect(taskSchema.safeParse({ title: 'Task', status: 'done' }).success).toBe(true);
    expect(taskSchema.safeParse({ title: 'Task', status: 'todo' }).success).toBe(false);
  });
});

describe('experienceDataSchema', () => {
  const base = {
    kind: 'role',
    organization: 'Org',
    title: 'Role',
    startDate: '2022-06-01',
    summary: ['x'],
  };

  it('rejects endDate before startDate', () => {
    const result = experienceDataSchema.safeParse({ ...base, endDate: '2021-06-01' });
    expect(result.success).toBe(false);
  });

  it('validates dates within the optional role history', () => {
    const role = { title: 'Intern', startDate: '2022-06-01' };
    expect(experienceDataSchema.parse({ ...base, roles: [role] }).roles?.[0]?.startDate)
      .toEqual(new Date(role.startDate));
    expect(experienceDataSchema.safeParse({ ...base, roles: [{ ...role, endDate: '2021-06-01' }] }).success)
      .toBe(false);
  });

  it('accepts an optional brief of 1–280 characters', () => {
    expect(experienceDataSchema.parse(base).brief).toBeUndefined();
    expect(experienceDataSchema.safeParse({ ...base, brief: 'x' }).success).toBe(true);
    expect(experienceDataSchema.safeParse({ ...base, brief: 'x'.repeat(280) }).success).toBe(true);
    expect(experienceDataSchema.safeParse({ ...base, brief: '' }).success).toBe(false);
    expect(experienceDataSchema.safeParse({ ...base, brief: 'x'.repeat(281) }).success).toBe(false);
  });
});

describe('researchDataSchema', () => {
  it('accepts submitted and rejects statuses outside the enum', () => {
    const base = { title: 'Paper', authors: ['A'], year: 2026, status: 'published' };
    expect(researchDataSchema.safeParse({ ...base, status: 'submitted' }).success).toBe(true);
    expect(researchDataSchema.safeParse({ ...base, status: 'retracted' }).success).toBe(false);
  });

  it('rejects an out-of-range year', () => {
    expect(
      researchDataSchema.safeParse({ title: 'Paper', authors: ['A'], year: 1899, status: 'published' })
        .success,
    ).toBe(false);
  });
});

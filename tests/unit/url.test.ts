import { describe, expect, it } from 'vitest';
import { absoluteLink, absoluteSiteUrl, authoredLink, siteUrl } from '../../src/lib/url';

describe('siteUrl', () => {
  it('joins paths onto a root base', () => {
    expect(siteUrl('/', '/projects/')).toBe('/projects/');
    expect(siteUrl('/', '')).toBe('/');
    expect(siteUrl('/', '/')).toBe('/');
  });

  it('joins paths onto a repository-subpath base', () => {
    expect(siteUrl('/portfolio/', '/projects/')).toBe('/portfolio/projects/');
    expect(siteUrl('/portfolio/', '/')).toBe('/portfolio/');
    expect(siteUrl('/portfolio', '/projects/')).toBe('/portfolio/projects/');
  });

  it('normalizes slashes', () => {
    expect(siteUrl('/', '//projects/')).toBe('/projects/');
    expect(siteUrl('/portfolio/', 'projects/')).toBe('/portfolio/projects/');
  });
});

describe('authoredLink', () => {
  it('prefixes root-relative paths and preserves their query and fragment', () => {
    expect(authoredLink('', '/projects/?kind=systems#project-one')).toBe('/projects/?kind=systems#project-one');
    expect(authoredLink('/portfolio/', '/projects/?kind=systems#project-one')).toBe(
      '/portfolio/projects/?kind=systems#project-one',
    );
  });

  it('preserves absolute and protocol-relative URLs', () => {
    for (const url of ['https://example.com/?a=b#doc', '//example.com/#doc', 'mailto:person@example.com']) {
      expect(authoredLink('/portfolio/', url)).toBe(url);
    }
  });
});

describe('absoluteSiteUrl', () => {
  it('builds canonical URLs for root deployments', () => {
    expect(absoluteSiteUrl('https://abhayhk2001.github.io', '/', '/projects/')).toBe(
      'https://abhayhk2001.github.io/projects/',
    );
  });

  it('builds canonical URLs for subpath deployments', () => {
    expect(
      absoluteSiteUrl('https://abhayhk2001.github.io', '/portfolio/', '/research/'),
    ).toBe('https://abhayhk2001.github.io/portfolio/research/');
  });
});

describe('absoluteLink (404 use)', () => {
  it('produces root-relative absolute links from any base', () => {
    expect(absoluteLink('/', '/')).toBe('/');
    expect(absoluteLink('/portfolio/', '/')).toBe('/portfolio/');
    expect(absoluteLink('/portfolio/', '/projects/')).toBe('/portfolio/projects/');
  });
});

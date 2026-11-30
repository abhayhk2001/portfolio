/**
 * Plain-Node content file discovery and parsing for authoring scripts.
 * Mirrors the Astro collection loaders (glob for Markdown/YAML, single
 * profile file) without depending on the Astro build.
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { parse as parseYaml } from 'yaml';

export const CONTENT_ROOT = resolve(process.cwd(), 'src', 'content');
export const PROJECTS_DIR = join(CONTENT_ROOT, 'projects');
export const RESEARCH_DIR = join(CONTENT_ROOT, 'research');
export const EXPERIENCE_DIR = join(CONTENT_ROOT, 'experience');
export const PROFILE_FILE = join(CONTENT_ROOT, 'profile', 'profile.yaml');

export const ASSET_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg', '.webp', '.avif', '.svg', '.gif']);
/** Extensions allowed for document references (the profile `cvFile`). */
export const DOCUMENT_EXTENSIONS = new Set(['.pdf']);

export interface MarkdownFile {
  slug: string;
  filePath: string;
  /** Raw parsed frontmatter (before schema validation). */
  frontmatter: unknown;
  body: string;
}

export interface YamlFile {
  slug: string;
  filePath: string;
  data: unknown;
}

function walk(dir: string, extension: string, result: { slug: string; filePath: string }[]): void {
  if (!existsSync(dir)) return;
  for (const entry of readdirSync(dir)) {
    const fullPath = join(dir, entry);
    const stat = statSync(fullPath);
    if (stat.isDirectory()) {
      walk(fullPath, extension, result);
    } else if (entry.endsWith(extension)) {
      result.push({
        slug: relative(dir, fullPath).slice(0, -extension.length).replaceAll('\\', '/'),
        filePath: fullPath,
      });
    }
  }
}

/** Split YAML frontmatter from a Markdown document. */
export function splitFrontmatter(text: string): { frontmatter: string; body: string } {
  const match = /^---\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/.exec(text);
  if (match === null) {
    return { frontmatter: '', body: text };
  }
  return { frontmatter: match[1] ?? '', body: text.slice(match[0].length) };
}

export function listProjectFiles(): MarkdownFile[] {
  const found: { slug: string; filePath: string }[] = [];
  walk(PROJECTS_DIR, '.md', found);
  return found
    .sort((a, b) => a.slug.localeCompare(b.slug))
    .map(({ slug, filePath }) => {
      const text = readFileSync(filePath, 'utf8');
      const { frontmatter, body } = splitFrontmatter(text);
      return { slug, filePath, frontmatter: parseYaml(frontmatter), body };
    });
}

export function listYamlRecords(dir: string): YamlFile[] {
  const found: { slug: string; filePath: string }[] = [];
  walk(dir, '.yaml', found);
  return found
    .sort((a, b) => a.slug.localeCompare(b.slug))
    .map(({ slug, filePath }) => ({ slug, filePath, data: parseYaml(readFileSync(filePath, 'utf8')) }));
}

export function readProfile(): YamlFile | undefined {
  if (!existsSync(PROFILE_FILE)) return undefined;
  return { slug: 'profile', filePath: PROFILE_FILE, data: parseYaml(readFileSync(PROFILE_FILE, 'utf8')) };
}

/** Resolve an authored asset reference relative to its owning content file. */
export function resolveAssetPath(filePath: string, reference: string): string {
  return resolve(dirname(filePath), reference);
}

/**
 * Validate an authored asset reference: exists, allowed extension. Image
 * fields use the default `ASSET_EXTENSIONS`; pass `DOCUMENT_EXTENSIONS` for
 * document fields such as `cvFile`.
 */
export function checkAssetReference(
  filePath: string,
  reference: string,
  field: string,
  allowedExtensions: ReadonlySet<string> = ASSET_EXTENSIONS,
): string[] {
  const errors: string[] = [];
  if (!reference.startsWith('./')) {
    return [`${filePath}: ${field} must be a relative path starting with "./"`];
  }
  const target = resolveAssetPath(filePath, reference);
  if (!existsSync(target)) {
    errors.push(`${filePath}: ${field} references "${reference}" which does not exist`);
  } else {
    const extension = reference.slice(reference.lastIndexOf('.')).toLowerCase();
    if (!allowedExtensions.has(extension)) {
      errors.push(
        `${filePath}: ${field} references "${reference}" with unsupported extension "${extension}"`,
      );
    }
  }
  return errors;
}

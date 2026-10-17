/**
 * Scaffold a new project record: `npm run project:new -- <slug>`.
 *
 * Creates src/content/projects/<slug>.md from templates/project.md with
 * the slug validated, the file stamped with today's date, and safe
 * draft defaults. Refuses to overwrite an existing file.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { SLUG_PATTERN } from '../src/lib/content/schemas';
import { PROJECTS_DIR } from './lib/content-reader';

const slug = process.argv[2];

if (slug === undefined || slug === '') {
  console.error('Usage: npm run project:new -- <slug>');
  console.error('  <slug> uses lowercase letters, digits, and single hyphens (a-z0-9-).');
  process.exitCode = 1;
} else if (!SLUG_PATTERN.test(slug)) {
  console.error(`Invalid slug "${slug}".`);
  console.error('Use lowercase letters, digits, and single hyphens, e.g. "my-project".');
  process.exitCode = 1;
} else {
  const target = join(PROJECTS_DIR, `${slug}.md`);
  if (existsSync(target)) {
    console.error(`A project file already exists at ${target}.`);
    console.error('Edit it directly or choose a different slug; nothing was changed.');
    process.exitCode = 1;
  } else {
    const templatePath = resolve(process.cwd(), 'templates', 'project.md');
    const template = readFileSync(templatePath, 'utf8');
    const today = new Date().toISOString().slice(0, 10);
    const contents = template.replace('updatedAt: "1970-01-01"', `updatedAt: "${today}"`);
    writeFileSync(target, contents);
    console.log(`Created src/content/projects/${slug}.md (publication: draft).`);
    console.log('Next steps:');
    console.log('  1. Fill in title, summary, category, and technologies.');
    console.log('  2. Set publication: published when it is ready to appear on the site.');
    console.log('  3. Run `npm run content:validate` and `npm run build`.');
  }
}

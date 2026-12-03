/**
 * Offline content validation: `npm run content:validate`.
 *
 * Validates every authored file against the shared zod schemas, checks
 * cross-record rules (featured ordering, dangling project references,
 * slug format), and verifies authored asset references. Runs without
 * network access and without the Astro build; it is also the first step
 * of `npm run build`, so invalid manually maintained content fails the
 * build in every presentation mode.
 */
import { relative } from 'node:path';
import { z } from 'zod';
import { resolveCvFile } from '../src/lib/content/cv-files';
import {
  checkFeaturedRules,
  checkProjectReferences,
  checkPublishReadiness,
  checkSlugFormat,
} from '../src/lib/content/rules';
import type { PublicationStatus } from '../src/lib/content/schemas';
import {
  experienceDataSchema,
  profileDataSchema,
  projectDataSchema,
  researchDataSchema,
} from '../src/lib/content/schemas';
import {
  EXPERIENCE_DIR,
  RESEARCH_DIR,
  checkAssetReference,
  listProjectFiles,
  listYamlRecords,
  readProfile,
} from './lib/content-reader';

const projectFileSchema = projectDataSchema
  .extend({
    cover: z.string().optional(),
    coverAlt: z.string().min(1).max(200).optional(),
  })
  .superRefine((data, ctx) => {
    if (data.cover !== undefined && data.coverAlt === undefined) {
      ctx.addIssue({
        code: 'custom',
        message: 'coverAlt is required when a cover image is set',
        path: ['coverAlt'],
      });
    }
    if (data.cover === undefined && data.coverAlt !== undefined) {
      ctx.addIssue({ code: 'custom', message: 'coverAlt requires a cover image', path: ['coverAlt'] });
    }
  });

const profileFileSchema = profileDataSchema.extend({
  avatar: z.string().optional(),
});

function formatIssue(issue: z.core.$ZodIssue): string {
  const path = issue.path.length > 0 ? issue.path.join('.') : '(root)';
  return `${path}: ${issue.message}`;
}

const errors: string[] = [];
const counts = { projects: 0, research: 0, experience: 0, profile: 0 };

// Projects
const projectFiles = listProjectFiles();
counts.projects = projectFiles.length;

const ruleProjects: {
  slug: string;
  publication: PublicationStatus;
  featured: boolean;
  featuredOrder: number | undefined;
  technologies: string[];
}[] = [];

for (const file of projectFiles) {
  const parsed = projectFileSchema.safeParse(file.frontmatter);
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      errors.push(`projects/${file.slug}.md: ${formatIssue(issue)}`);
    }
    continue;
  }
  const data = parsed.data;
  ruleProjects.push({
    slug: file.slug,
    publication: data.publication,
    featured: data.featured,
    featuredOrder: data.featuredOrder,
    technologies: data.technologies,
  });
  if (data.cover !== undefined) {
    errors.push(...checkAssetReference(file.filePath, data.cover, 'cover'));
  }
}

errors.push(...checkSlugFormat(projectFiles.map((file) => file.slug)));

// Research
const researchFiles = listYamlRecords(RESEARCH_DIR);
counts.research = researchFiles.length;
const ruleResearch: { slug: string; projectSlug?: string | undefined }[] = [];
for (const file of researchFiles) {
  const parsed = researchDataSchema.safeParse(file.data);
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      errors.push(`research/${file.slug}.yaml: ${formatIssue(issue)}`);
    }
    continue;
  }
  ruleResearch.push({ slug: file.slug, projectSlug: parsed.data.projectSlug });
}

// Experience
const experienceFiles = listYamlRecords(EXPERIENCE_DIR);
counts.experience = experienceFiles.length;
for (const file of experienceFiles) {
  const path = relative(EXPERIENCE_DIR, file.filePath);
  // Use the full relative stem to catch nested files as well as invalid names.
  const slugErrors = checkSlugFormat([path.slice(0, -'.yaml'.length)]);
  errors.push(...slugErrors.map((error) => `experience/${path}: ${error}`));
  const parsed = experienceDataSchema.safeParse(file.data);
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      errors.push(`experience/${path}: ${formatIssue(issue)}`);
    }
  }
}

// Profile
// The profile record is optional: content mode renders an empty
// sidebar when it is absent.
const profile = readProfile();
if (profile !== undefined) {
  counts.profile = 1;
  const parsed = profileFileSchema.safeParse(profile.data);
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      errors.push(`profile/profile.yaml: ${formatIssue(issue)}`);
    }
  } else {
    if (parsed.data.avatar !== undefined) {
      errors.push(...checkAssetReference(profile.filePath, parsed.data.avatar, 'avatar'));
    }
    if (parsed.data.cvFile !== undefined) {
      try {
        resolveCvFile(parsed.data.cvFile);
      } catch (error) {
        errors.push(`profile/profile.yaml: ${(error as Error).message}`);
      }
    }
  }
}

// Cross-record rules
errors.push(...checkFeaturedRules(ruleProjects));
errors.push(...checkProjectReferences(ruleProjects, ruleResearch));
errors.push(...checkPublishReadiness(ruleProjects));

// Report
if (errors.length > 0) {
  console.error(`Content validation failed with ${errors.length} error(s):`);
  for (const error of errors) console.error(`  - ${error}`);
  process.exitCode = 1;
} else {
  console.log(
    `Content OK: ${counts.projects} project(s), ${counts.research} research record(s), ` +
      `${counts.experience} experience record(s), ${counts.profile} profile record(s).`,
  );
}

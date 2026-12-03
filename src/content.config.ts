import { defineCollection } from 'astro:content';
import { file, glob } from 'astro/loaders';
import { parse as parseYaml } from 'yaml';
import { z } from 'zod';
import { resolvePresentationMode } from './site.config';
import {
  experienceDataSchema,
  profileDataSchema,
  projectDataSchema,
  researchDataSchema,
} from './lib/content/schemas';
import { publishedGlob } from './lib/content/published-loader';
import { PROFILE_PATH } from './lib/content/cv-files';

/**
 * Skeleton mode sources the collections from empty skeleton directories so
 * that authored files — and every asset they reference — stay out of the
 * build graph entirely: no validation, no processing, no emission, no data
 * in the output. Content mode sources the authored directories.
 *
 * The projects collection uses a published-only loader: draft and archived
 * records never enter the content store, so their assets are never emitted
 * and their data can never reach the output. All authored files are still
 * validated by `npm run content:validate` before every build, in both
 * modes.
 */
const skeletonMode = resolvePresentationMode() === 'skeleton';
const projectsBase = skeletonMode
  ? './src/content-skeleton/projects'
  : './src/content/projects';
const researchBase = skeletonMode
  ? './src/content-skeleton/research'
  : './src/content/research';
const experienceBase = skeletonMode
  ? './src/content-skeleton/experience'
  : './src/content/experience';
const profileFile = skeletonMode
  ? 'src/content-skeleton/profile/profile.yaml'
  : PROFILE_PATH;

const projects = defineCollection({
  loader: publishedGlob({ base: projectsBase }),
  schema: ({ image }) =>
    projectDataSchema
      .extend({
        /** Optional card image; path relative to the Markdown file, stored outside public/. */
        cover: image().optional(),
        /** Alt text; required whenever a cover image is set. */
        coverAlt: z.string().min(1).max(200).optional(),
      })
      .superRefine((data, ctx) => {
        if (data.cover !== undefined && (data.coverAlt === undefined || data.coverAlt === '')) {
          ctx.addIssue({
            code: 'custom',
            message: 'coverAlt is required when a cover image is set',
            path: ['coverAlt'],
          });
        }
        if (data.cover === undefined && data.coverAlt !== undefined) {
          ctx.addIssue({
            code: 'custom',
            message: 'coverAlt requires a cover image',
            path: ['coverAlt'],
          });
        }
      }),
});

const research = defineCollection({
  loader: glob({ base: researchBase, pattern: '**/*.yaml' }),
  schema: researchDataSchema,
});

const experience = defineCollection({
  loader: glob({ base: experienceBase, pattern: '**/*.yaml' }),
  schema: experienceDataSchema,
});

const profile = defineCollection({
  loader: file(profileFile, {
    parser: (text) => [{ id: 'profile', ...parseYaml(text) }],
  }),
  schema: ({ image }) =>
    profileDataSchema.extend({
      /** Optional avatar; path relative to profile.yaml, stored outside public/. */
      avatar: image().optional(),
    }),
});

export const collections = { projects, research, experience, profile };

import { defineCollection } from 'astro:content';
import { file, glob } from 'astro/loaders';
import { parse as parseYaml } from 'yaml';
import { z } from 'zod';
import {
  experienceDataSchema,
  profileDataSchema,
  projectDataSchema,
  researchDataSchema,
} from './lib/content/schemas';

const projects = defineCollection({
  loader: glob({ base: './src/content/projects', pattern: '**/*.md' }),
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
  loader: glob({ base: './src/content/research', pattern: '**/*.yaml' }),
  schema: researchDataSchema,
});

const experience = defineCollection({
  loader: glob({ base: './src/content/experience', pattern: '**/*.yaml' }),
  schema: experienceDataSchema,
});

const profile = defineCollection({
  loader: file('src/content/profile/profile.yaml', {
    parser: (text) => [{ id: 'profile', ...parseYaml(text) }],
  }),
  schema: ({ image }) =>
    profileDataSchema.extend({
      /** Optional avatar; path relative to profile.yaml, stored outside public/. */
      avatar: image().optional(),
    }),
});

export const collections = { projects, research, experience, profile };

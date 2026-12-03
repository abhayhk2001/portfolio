import { readFileSync } from 'node:fs';
import type { APIRoute, GetStaticPaths } from 'astro';
import { getCollection } from 'astro:content';
import { resolveCvFile } from '../lib/content/cv-files';
import { resolvePresentationMode } from '../site.config';

export const getStaticPaths: GetStaticPaths = async () => {
  if (resolvePresentationMode() !== 'content') return [];
  const cvFile = (await getCollection('profile'))[0]?.data.cvFile;
  return cvFile === undefined ? [] : [{ params: { document: 'cv' }, props: { cvFile } }];
};

export const GET: APIRoute<{ cvFile: string }> = ({ props }) => {
  const pdf = readFileSync(resolveCvFile(props.cvFile));
  return new Response(pdf, { headers: { 'Content-Type': 'application/pdf' } });
};

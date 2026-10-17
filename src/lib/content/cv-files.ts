/// <reference types="vite/client" />
/**
 * Resolves authored file references (the profile CV) to hashed build URLs.
 * Files live next to the authored content, outside public/, and are only
 * emitted when this resolver actually loads them — i.e. in content mode
 * when a published profile references them. Skeleton mode never calls
 * this module's loaders, so no authored file can reach the output.
 */
const profileFiles = import.meta.glob('/src/content/profile/*', {
  query: '?url',
  import: 'default',
});

/**
 * Resolve a cvFile reference (e.g. "./cv.pdf", relative to profile.yaml)
 * to its bundled URL. Returns undefined when no file matches.
 */
export async function resolveCvUrl(cvFile: string): Promise<string | undefined> {
  if (!cvFile.startsWith('./')) return undefined;
  const key = `/src/content/profile/${cvFile.slice(2)}`;
  const loader = profileFiles[key];
  if (loader === undefined) return undefined;
  return (await loader()) as string | undefined;
}

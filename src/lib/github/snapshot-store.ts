/**
 * Build-time snapshot access. Reads the tracked sanitized snapshot from
 * src/data/github-snapshot.json, strictly validating it. Any problem
 * (missing file, malformed JSON, failed validation) yields `undefined`,
 * which the UI renders as an honest absence — never as zero activity.
 */
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { githubSnapshotSchema, type GitHubSnapshot } from './snapshot-schema';

const SNAPSHOT_PATH = resolve(process.cwd(), 'src', 'data', 'github-snapshot.json');

export function loadSnapshot(): GitHubSnapshot | undefined {
  try {
    if (!existsSync(SNAPSHOT_PATH)) return undefined;
    const raw = readFileSync(SNAPSHOT_PATH, 'utf8');
    const parsed: unknown = JSON.parse(raw);
    return githubSnapshotSchema.parse(parsed);
  } catch {
    return undefined;
  }
}

export { SNAPSHOT_PATH };

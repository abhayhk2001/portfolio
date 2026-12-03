/**
 * Build-time snapshot access. Reads the sanitized snapshot from
 * src/data/github-snapshot.json, strictly validating it. Any problem
 * (missing file, malformed JSON, failed validation, or a username mismatch) yields `undefined`,
 * which the UI renders as an absence note — never as zero activity.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { githubSnapshotSchema, snapshotForUsername, type GitHubSnapshot } from './snapshot-schema';

const SNAPSHOT_PATH = resolve(process.cwd(), 'src', 'data', 'github-snapshot.json');

export function loadSnapshot(username: string): GitHubSnapshot | undefined {
  try {
    const raw = readFileSync(SNAPSHOT_PATH, 'utf8');
    const parsed: unknown = JSON.parse(raw);
    return snapshotForUsername(githubSnapshotSchema.parse(parsed), username);
  } catch {
    return undefined;
  }
}

export { SNAPSHOT_PATH };

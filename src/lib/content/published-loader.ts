/**
 * Published-only content loader (projects collection).
 *
 * Mirrors Astro's built-in `glob()` loader for Markdown files, with one
 * deliberate difference: entries whose frontmatter `publication` is not
 * `"published"` are never added to the content store. That keeps draft and
 * archived records — and every asset they reference — completely out of
 * the build: no rendering, no image emission, no presence in the content
 * layer's data store or asset maps.
 *
 * Drafts and archived records remain fully validated by the file-based
 * `npm run content:validate` step, which scans the authored directory
 * regardless of publication state.
 */
import { promises as fs } from 'node:fs';
import { relative } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

/** Deliberately narrow frontmatter probe; full validation stays elsewhere. */
const FRONTMATTER_PUBLICATION = /publication:\s*["']?([a-z-]+)["']?/;

async function walk(dir: string, extension: string, out: string[]): Promise<void> {
  let entries: string[] = [];
  try {
    entries = await fs.readdir(dir, { withFileTypes: true });
  } catch {
    return; // missing directory: nothing to load
  }
  for (const entry of entries) {
    const fullPath = `${dir}/${entry.name}`;
    if (entry.isDirectory()) {
      await walk(fullPath, extension, out);
    } else if (entry.name.endsWith(extension)) {
      out.push(fullPath);
    }
  }
}

export interface PublishedLoaderOptions {
  /** Directory to scan, resolved against the Astro project root. */
  base: string;
}

export function publishedGlob(options: PublishedLoaderOptions) {
  return {
    name: 'published-glob-loader',
    load: async ({
      config,
      store,
      parseData,
      generateDigest,
      logger,
      watcher,
      entryTypes,
    }: {
      config: { root: URL };
      store: {
        keys(): Iterable<string>;
        get(id: string): { digest?: string; filePath?: string } | undefined;
        set(entry: {
          id: string;
          data: unknown;
          body?: string;
          filePath?: string;
          digest: string;
          deferredRender?: boolean;
        }): void;
        delete(id: string): void;
      };
      parseData(input: { id: string; data: unknown; filePath: string }): Promise<unknown>;
      generateDigest(contents: string): string;
      logger: { warn(message: string): void };
      watcher?: {
        add(path: string): void;
        on(event: 'change' | 'add' | 'unlink', callback: () => void): void;
      };
      entryTypes: Map<
        string,
        {
          getEntryInfo(input: {
            contents: string;
            fileUrl: URL;
          }): Promise<{ body: string; data: unknown }>;
        }
      >;
    }) => {
      const baseUrl = new URL(options.base, config.root);
      if (!baseUrl.pathname.endsWith('/')) baseUrl.pathname = `${baseUrl.pathname}/`;
      const rootPath = fileURLToPath(config.root);
      const basePath = fileURLToPath(baseUrl);

      const idForPath = (absolutePath: string): string =>
        relative(basePath, absolutePath).replaceAll('\\', '/').replace(/\.md$/, '');

      const syncEntry = async (absolutePath: string): Promise<void> => {
        const relativePath = relative(rootPath, absolutePath).replaceAll('\\', '/');
        const id = idForPath(absolutePath);
        let contents: string;
        try {
          contents = await fs.readFile(absolutePath, 'utf8');
        } catch {
          logger.warn(`Error reading ${relativePath}`);
          return;
        }

        // Editorial gate: only published records reach the content store.
        const publication = FRONTMATTER_PUBLICATION.exec(contents)?.[1];
        
        if (publication !== 'published') {
          store.delete(id);
          return;
        }

        const entryType = entryTypes.get('.md');
        if (entryType === undefined) {
          logger.warn(`No entry type found for ${relativePath}`);
          return;
        }
        const { body, data } = await entryType.getEntryInfo({
          contents,
          fileUrl: pathToFileURL(absolutePath),
        });
        const digest = generateDigest(contents);
        const existing = store.get(id);
        if (existing !== undefined && existing.digest === digest && existing.filePath !== undefined) {
          return; // unchanged
        }
        const parsedData = await parseData({ id, data, filePath: absolutePath });
        store.set({
          id,
          data: parsedData,
          body,
          filePath: relativePath,
          digest,
          deferredRender: true,
        });
      };

      const loadAll = async (): Promise<void> => {
        const current: string[] = [];
        await walk(fileURLToPath(baseUrl), '.md', current);
        if (current.length === 0) {
          logger.warn(`No files found matching "**/*.md" in directory "${options.base}"`);
        }
        const seenIds = new Set<string>();
        for (const absolutePath of current) {
          seenIds.add(idForPath(absolutePath));
          await syncEntry(absolutePath);
        }
        // Remove entries whose files no longer exist or are no longer published.
        for (const id of [...store.keys()]) {
          if (!seenIds.has(id)) store.delete(id);
        }
      };

      await loadAll();

      if (watcher === undefined) return;
      watcher.add(fileURLToPath(baseUrl));
      watcher.on('change', loadAll);
      watcher.on('add', loadAll);
      watcher.on('unlink', loadAll);
    },
  };
}

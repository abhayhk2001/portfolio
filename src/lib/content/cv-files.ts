import { accessSync, constants, realpathSync, statSync } from 'node:fs';
import { basename, dirname, extname, isAbsolute, join, relative, resolve, sep, win32 } from 'node:path';

export const PROFILE_PATH = 'src/content/profile/profile.yaml';

function isWithin(directory: string, file: string): boolean {
  const path = relative(directory, file);
  return path !== '' && path !== '..' && !path.startsWith(`..${sep}`) && !isAbsolute(path);
}

/** Resolve the authored CV without allowing traversal or symlinks out of the profile directory. */
export function resolveCvFile(reference: string): string {
  const directory = resolve(dirname(PROFILE_PATH));
  const file = resolve(directory, reference);
  const message = `cvFile "${reference}" must reference a regular PDF inside the profile directory`;
  if (
    win32.parse(reference).root !== '' ||
    extname(reference).toLowerCase() !== '.pdf' ||
    !isWithin(directory, file)
  ) {
    throw new Error(message);
  }

  try {
    const realDirectory = join(realpathSync(dirname(directory)), basename(directory));
    const realFile = realpathSync(file);
    if (isWithin(realDirectory, realFile) && statSync(realFile).isFile()) {
      accessSync(realFile, constants.R_OK);
      return realFile;
    }
  } catch (cause) {
    throw new Error(`${message} (file is missing or inaccessible)`, { cause });
  }
  throw new Error(message);
}

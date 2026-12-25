/**
 * @file Finds where a source is: in the project, or in an installed package.
 */

import { findPackageFolder } from './find-package-folder.js';

/**
 * The prefix of a source inside an installed package.
 */
const NPM_PREFIX = 'npm:';

/**
 * Matches a package name, scoped or not, with no glob or path characters.
 */
const PACKAGE_NAME_REGEX = /^(?:@[\w.~-]+\/)?[\w~-][\w.~-]*$/u;

/**
 * A source split into the folder it resolves against and the path or pattern
 * inside that folder.
 */
interface SourceLocation {
  /**
  The absolute path of the folder the source resolves against.
  */
  base: string;
  /**
  The path or glob pattern inside the folder.
  */
  inner: string;
  /**
  Whether the source must stay inside `base`.
  */
  isConfined: boolean;
}

/**
 * Splits a source into the folder it resolves against and the path inside
 * it. An `npm:<package>/<path>` source resolves inside the package folder.
 *
 * @param source - The source as given on the command line.
 * @param cwd - The folder that relative paths resolve against.
 * @returns The folder and the path inside it.
 * @throws {Error} When an `npm:` source has no valid package name, or the
 * package is not installed.
 */
export async function locateSource(
  source: string,
  cwd: string,
): Promise<SourceLocation> {
  if (!source.startsWith(NPM_PREFIX)) {
    return { base: cwd, inner: source, isConfined: false };
  }

  // Split the name of the package from the path. A name with a scope, such as
  // `@famiglio/rites`, has two parts.
  const segments = source.slice(NPM_PREFIX.length).split('/');
  const nameLength = segments[0]?.startsWith('@') === true ? 2 : 1;
  const name = segments.slice(0, nameLength).join('/');

  if (!PACKAGE_NAME_REGEX.test(name)) {
    throw new Error(`Invalid package name in ${source}`);
  }

  // Without a path, the source is the whole package.
  const inner = segments.slice(nameLength).join('/');

  return {
    base: await findPackageFolder(name, cwd),
    inner: inner === '' ? '.' : inner,
    isConfined: true,
  };
}

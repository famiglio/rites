/**
 * @file The `rites sync` command: copies source files or folders, given as
 * paths or glob patterns, or as `npm:` paths inside installed packages, into
 * each target folder. Writes to the file system, creating the target folders
 * when they are missing.
 */

import type { Stats } from 'node:fs';
import { cp, glob, mkdir, realpath, stat } from 'node:fs/promises';
import { findPackageJSON } from 'node:module';
import path from 'node:path';
import process from 'node:process';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';

import { print, printError, printSuccess, printWarning } from '../output.js';
import { runSyncVersion } from './sync-version.js';

/**
 * Matches the characters that make a path a glob pattern.
 */
const GLOB_PATTERN_REGEX = /[*?[\]{}]/u;

/**
 * The prefix of a source inside an installed package.
 */
const NPM_PREFIX = 'npm:';

/**
 * Matches a package name, scoped or not, with no glob or path characters.
 */
const PACKAGE_NAME_REGEX = /^(?:@[\w.~-]+\/)?[\w~-][\w.~-]*$/u;

/**
 * The help text of the `sync` command.
 */
export const SYNC_HELP: string = [
  'Usage: rites sync --origin <source>... --dest <folder>...',
  '',
  'Copies each source file or folder into each target folder.',
  'Sources and targets are paths or glob patterns, relative to the current folder.',
  'A source npm:<package>/<path> is a path or glob pattern inside an installed package.',
  'A target folder that does not exist is created; a target pattern matches folders only.',
  'Each option accepts several patterns separated by commas.',
  '',
  'Options:',
  '  -o, --origin <source>  A source file, folder, glob pattern or npm: path (repeatable)',
  '  -d, --dest <folder>    A target folder or glob pattern (repeatable)',
  '  -h, --help             Show this help',
  '',
  'Commands:',
  '  version                Check or update the Node.js, pnpm or plugin version',
  '',
  'Examples:',
  "  rites sync --origin LICENSE --dest 'packages/*'",
  '  rites sync -o .gitattributes,.gitignore -d .,packages/**',
  '  rites sync -o npm:@famiglio/eslint-plugin/package.json -d tmp/',
  '  rites sync version node --lts',
  '  rites sync version pnpm --fix',
].join('\n');

/**
 * Splits a comma-separated list of patterns. A comma inside braces (`{a,b}`)
 * or brackets (`[a,b]`) stays part of the pattern.
 *
 * @param value - The option value as given on the command line.
 * @returns The patterns, without empty entries.
 */
export function splitPatterns(value: string): string[] {
  const patterns: string[] = [];
  let current = '';
  let braces = 0;
  let brackets = 0;

  for (const character of value) {
    if (character === '{') {
      braces += 1;
    } else if (character === '}' && braces > 0) {
      braces -= 1;
    } else if (character === '[') {
      brackets += 1;
    } else if (character === ']' && brackets > 0) {
      brackets -= 1;
    } else if (character === ',' && braces === 0 && brackets === 0) {
      if (current !== '') {
        patterns.push(current);
      }

      current = '';
      continue;
    }

    current += character;
  }

  if (current !== '') {
    patterns.push(current);
  }

  return patterns;
}

/**
 * One copy of a source into a target folder.
 */
export interface CopyOperation {
  /**
  The absolute path of the source file or folder.
  */
  source: string;
  /**
  The absolute path the source is copied to.
  */
  destination: string;
}

/**
 * The options of {@link copyFiles}.
 */
export interface CopyFilesOptions {
  /**
  The folder that relative paths and patterns resolve against.
  */
  cwd?: string;
}

/**
 * Reads the stats of a path, or returns `undefined` when it does not exist.
 *
 * @param targetPath - The path to inspect.
 * @returns The stats, or `undefined` when nothing is at the path.
 */
async function statIfExists(targetPath: string): Promise<Stats | undefined> {
  try {
    return await stat(targetPath);
  } catch (error: unknown) {
    // A missing path is an expected answer; every other error is real.
    if (error instanceof Error && 'code' in error && error.code === 'ENOENT') {
      return undefined;
    }

    throw new Error(`Could not read ${targetPath}`, { cause: error });
  }
}

/**
 * Expands a glob pattern into absolute paths.
 *
 * @param pattern - The pattern or literal path.
 * @param cwd - The folder the pattern resolves against.
 * @returns The absolute paths that match.
 */
async function expand(pattern: string, cwd: string): Promise<string[]> {
  const matches: string[] = [];
  const found = glob(pattern, { cwd });

  for await (const match of found) {
    matches.push(path.resolve(cwd, match));
  }

  return matches;
}

/**
 * Tells whether a path is a folder or inside it.
 *
 * @param folder - The absolute path of the folder.
 * @param target - The absolute path to check.
 * @returns `true` when the path does not leave the folder.
 */
function isInside(folder: string, target: string): boolean {
  const relative = path.relative(folder, target);

  return (
    relative !== '..' &&
    !relative.startsWith(`..${path.sep}`) &&
    !path.isAbsolute(relative)
  );
}

/**
 * Finds the folder of an installed package, the way Node.js finds an import
 * from the given folder, but without the package's `exports`.
 *
 * @param name - The scoped or unscoped name, such as `@famiglio/ide-config`.
 * @param cwd - The folder the lookup starts from.
 * @returns The real path of the package folder.
 * @throws {Error} When the package is not installed.
 */
async function findPackageFolder(name: string, cwd: string): Promise<string> {
  let packageJson: string | undefined;

  try {
    packageJson = findPackageJSON(
      name,
      pathToFileURL(path.join(cwd, 'index.js')),
    );
  } catch (error: unknown) {
    // A missing package is reported below; every other error is real.
    if (
      !(error instanceof Error) ||
      !('code' in error) ||
      error.code !== 'ERR_MODULE_NOT_FOUND'
    ) {
      throw new Error(`Could not find the package ${name}`, { cause: error });
    }
  }

  if (packageJson === undefined) {
    throw new Error(`Package is not installed: ${name}`);
  }

  // pnpm links packages; the real path keeps a folder from being copied as a
  // link.
  return realpath(path.dirname(packageJson));
}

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
async function locateSource(
  source: string,
  cwd: string,
): Promise<SourceLocation> {
  if (!source.startsWith(NPM_PREFIX)) {
    return { base: cwd, inner: source, isConfined: false };
  }

  const segments = source.slice(NPM_PREFIX.length).split('/');
  const nameLength = segments[0]?.startsWith('@') === true ? 2 : 1;
  const name = segments.slice(0, nameLength).join('/');

  if (!PACKAGE_NAME_REGEX.test(name)) {
    throw new Error(`Invalid package name in ${source}`);
  }

  const inner = segments.slice(nameLength).join('/');

  return {
    base: await findPackageFolder(name, cwd),
    inner: inner === '' ? '.' : inner,
    isConfined: true,
  };
}

/**
 * Resolves the source paths, patterns and `npm:` paths into existing paths.
 *
 * @param patterns - The source paths, glob patterns or `npm:` paths.
 * @param cwd - The folder they resolve against.
 * @returns The absolute paths, without duplicates.
 * @throws {Error} When a literal path does not exist, an `npm:` package is
 * not installed, or an `npm:` path leaves its package folder.
 */
async function resolveSources(
  patterns: readonly string[],
  cwd: string,
): Promise<string[]> {
  const sources = new Set<string>();

  for (const pattern of patterns) {
    const { base, inner, isConfined } = await locateSource(pattern, cwd);
    const resolved = path.resolve(base, inner);

    if (isConfined && !isInside(base, resolved)) {
      throw new Error(`Source path leaves its package: ${pattern}`);
    }

    const matches = await expand(inner, base);

    for (const match of matches) {
      if (isConfined && !isInside(base, match)) {
        throw new Error(`Source path leaves its package: ${pattern}`);
      }

      sources.add(match);
    }

    if (matches.length > 0 || GLOB_PATTERN_REGEX.test(inner)) {
      continue;
    }

    if ((await statIfExists(resolved)) === undefined) {
      throw new Error(`Source path does not exist: ${pattern}`);
    }

    sources.add(resolved);
  }

  return [...sources];
}

/**
 * Resolves the target paths and patterns into folders. A pattern keeps only
 * the folders it matches; a literal path is kept even when it does not exist
 * yet, so that the copy creates it.
 *
 * @param patterns - The target folder paths or glob patterns.
 * @param cwd - The folder they resolve against.
 * @returns The absolute folder paths, without duplicates.
 */
async function resolveTargetFolders(
  patterns: readonly string[],
  cwd: string,
): Promise<string[]> {
  const folders = new Set<string>();

  for (const pattern of patterns) {
    const matches = await expand(pattern, cwd);

    for (const match of matches) {
      const stats = await statIfExists(match);

      if (stats?.isDirectory() === true) {
        folders.add(match);
      }
    }

    if (matches.length > 0 || GLOB_PATTERN_REGEX.test(pattern)) {
      continue;
    }

    folders.add(path.resolve(cwd, pattern));
  }

  return [...folders];
}

/**
 * Copies each source file or folder into each target folder, replacing the
 * files that already exist there. A source is never copied into itself.
 *
 * @param sourcePatterns - The source paths, glob patterns, or `npm:` paths
 * inside installed packages.
 * @param targetPatterns - The target folder paths or glob patterns.
 * @param options - The folder that relative paths resolve against.
 * @returns The copies that were made, empty when nothing matched.
 * @throws {Error} When a literal source does not exist, an `npm:` source is
 * invalid, not installed or leaves its package, or two sources with the same
 * name would be copied to the same place.
 */
export async function copyFiles(
  sourcePatterns: readonly string[],
  targetPatterns: readonly string[],
  options: CopyFilesOptions = {},
): Promise<CopyOperation[]> {
  const cwd = path.resolve(options.cwd ?? process.cwd());
  const [sources, targetFolders] = await Promise.all([
    resolveSources(sourcePatterns, cwd),
    resolveTargetFolders(targetPatterns, cwd),
  ]);

  const operations: CopyOperation[] = [];

  for (const source of sources) {
    for (const targetFolder of targetFolders) {
      const destination = path.join(targetFolder, path.basename(source));
      const isSelfOrNested =
        destination === source ||
        destination.startsWith(`${source}${path.sep}`);

      if (!isSelfOrNested) {
        operations.push({ source, destination });
      }
    }
  }

  // The copies run concurrently, so two sources with the same name in one
  // target would race, and the result would depend on which finished last.
  const sourceByDestination = new Map<string, string>();

  for (const { source, destination } of operations) {
    const previous = sourceByDestination.get(destination);

    if (previous !== undefined && previous !== source) {
      throw new Error(
        `Sources ${previous} and ${source} both copy to ${destination}`,
      );
    }

    sourceByDestination.set(destination, source);
  }

  await Promise.all(
    operations.map(async ({ source, destination }) => {
      await mkdir(path.dirname(destination), { recursive: true });
      await cp(source, destination, { recursive: true, force: true });
    }),
  );

  return operations;
}

/**
 * Runs the `sync` command with its arguments, and prints each copy.
 *
 * @param args - The arguments after `sync`.
 * @returns The exit code.
 */
export async function runSync(args: readonly string[]): Promise<number> {
  if (args[0] === 'version') {
    return runSyncVersion(args.slice(1));
  }

  const { values } = parseArgs({
    args: [...args],
    options: {
      origin: { type: 'string', short: 'o', multiple: true },
      dest: { type: 'string', short: 'd', multiple: true },
      help: { type: 'boolean', short: 'h' },
    },
  });

  if (values.help === true) {
    print(SYNC_HELP);

    return 0;
  }

  const origin = (values.origin ?? []).flatMap((value) => splitPatterns(value));
  const dest = (values.dest ?? []).flatMap((value) => splitPatterns(value));

  if (origin.length === 0 || dest.length === 0) {
    printError(`rites sync: --origin and --dest are required.\n\n${SYNC_HELP}`);

    return 1;
  }

  const operations = await copyFiles(origin, dest);

  if (operations.length === 0) {
    printWarning('rites sync: no source or target folder matched.');

    return 0;
  }

  for (const { source, destination } of operations) {
    printSuccess(`Copied: ${source} -> ${destination}`);
  }

  return 0;
}

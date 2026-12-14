/**
 * @file The `rites copyf` command: copies source files or folders, given as
 * paths or glob patterns, into each target folder. Writes to the file system,
 * creating the target folders when they are missing.
 */

import type { Stats } from 'node:fs';
import { cp, glob, mkdir, stat } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { parseArgs } from 'node:util';

/**
 * Matches the characters that make a path a glob pattern.
 */
const GLOB_PATTERN_REGEX = /[*?[\]{}]/u;

/**
 * The help text of the `copyf` command.
 */
export const COPYF_HELP: string = [
  'Usage: rites copyf --from <source>... --to <folder>...',
  '',
  'Copies each source file or folder into each target folder.',
  'Sources and targets are paths or glob patterns, relative to the current folder.',
  'A target folder that does not exist is created; a target pattern matches folders only.',
  '',
  'Options:',
  '  -f, --from <source>  A source file, folder or glob pattern (repeatable)',
  '  -t, --to <folder>    A target folder or glob pattern (repeatable)',
  '  -h, --help           Show this help',
].join('\n');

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
 * Resolves the source paths and patterns into existing paths.
 *
 * @param patterns - The source paths or glob patterns.
 * @param cwd - The folder they resolve against.
 * @returns The absolute paths, without duplicates.
 * @throws {Error} When a literal path does not exist.
 */
async function resolveSources(
  patterns: readonly string[],
  cwd: string,
): Promise<string[]> {
  const sources = new Set<string>();

  for (const pattern of patterns) {
    const matches = await expand(pattern, cwd);

    for (const match of matches) {
      sources.add(match);
    }

    if (matches.length > 0 || GLOB_PATTERN_REGEX.test(pattern)) {
      continue;
    }

    const resolved = path.resolve(cwd, pattern);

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
 * @param sourcePatterns - The source paths or glob patterns.
 * @param targetPatterns - The target folder paths or glob patterns.
 * @param options - The folder that relative paths resolve against.
 * @returns The copies that were made, empty when nothing matched.
 * @throws {Error} When a literal source does not exist, or when two sources
 * with the same name would be copied to the same place.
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
 * Runs the `copyf` command with its arguments, and prints each copy.
 *
 * @param args - The arguments after `copyf`.
 * @returns The exit code.
 */
export async function runCopyf(args: readonly string[]): Promise<number> {
  const { values } = parseArgs({
    args: [...args],
    options: {
      from: { type: 'string', short: 'f', multiple: true },
      to: { type: 'string', short: 't', multiple: true },
      help: { type: 'boolean', short: 'h' },
    },
  });

  if (values.help === true) {
    console.log(COPYF_HELP);

    return 0;
  }

  const from = values.from ?? [];
  const to = values.to ?? [];

  if (from.length === 0 || to.length === 0) {
    console.error(
      `rites copyf: --from and --to are required.\n\n${COPYF_HELP}`,
    );

    return 1;
  }

  const operations = await copyFiles(from, to);

  if (operations.length === 0) {
    console.warn('rites copyf: no source or target folder matched.');

    return 0;
  }

  for (const { source, destination } of operations) {
    console.log(`Copied: ${source} -> ${destination}`);
  }

  return 0;
}

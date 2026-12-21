/**
 * @file Compares or copies source files or folders (paths, glob patterns, or
 * `npm:` paths inside installed packages) into each target folder. Checks by
 * default; copies files and creates missing target folders only with `--fix`.
 */

import type { Stats } from 'node:fs';
import {
  cp,
  glob,
  mkdir,
  readdir,
  readFile,
  realpath,
  rm,
  stat,
} from 'node:fs/promises';
import { findPackageJSON } from 'node:module';
import path from 'node:path';
import process from 'node:process';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';

const GLOB_PATTERN_REGEX = /[*?[\]{}]/u;
const NPM_PREFIX = 'npm:';
const PACKAGE_NAME_REGEX = /^(?:@[\w.~-]+\/)?[\w~-][\w.~-]*$/u;

/**
 * The help text of the `fcp` script.
 */
export const FCP_HELP: string = [
  'Usage: node scripts/fcp.ts [--fix] --from <source>... --to <folder>...',
  '',
  'Checks or copies each source file or folder against each target folder.',
  'Sources and targets are paths or glob patterns, relative to the current folder.',
  'A source npm:<package>/<path> is a path or glob pattern inside an installed package.',
  'Checks by default and exits with 1 when any destination is missing or differs.',
  'With --fix, copies files and creates missing target folders.',
  '',
  'Options:',
  '  -f, --from <source>  A source file, folder, glob pattern or npm: path (repeatable)',
  '  -t, --to <folder>    A target folder or glob pattern (repeatable)',
  '      --fix            Copy sources into targets instead of only checking',
  '  -h, --help           Show this help',
].join('\n');

/**
 * One copy of a source into a target folder.
 */
export interface CopyOperation {
  /**
   * The absolute path the source is copied to.
   */
  readonly destination: string;
  /**
   * The absolute path of the source file or folder.
   */
  readonly source: string;
}

/**
 * The options of {@link planCopies} and {@link copyFiles}.
 */
export interface CopyFilesOptions {
  /**
   * The folder that relative paths and patterns resolve against.
   */
  readonly cwd?: string;
}

interface SourceLocation {
  readonly base: string;
  readonly inner: string;
  readonly isConfined: boolean;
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
    // A missing path is expected in checks and target resolution; rethrow other errors.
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
 * Finds the folder of an installed package without checking `exports`.
 *
 * @param name - The scoped or unscoped package name.
 * @param cwd - The folder the lookup starts from.
 * @returns The real path of the package folder.
 */
async function findPackageFolder(name: string, cwd: string): Promise<string> {
  let packageJson: string | undefined;

  try {
    packageJson = findPackageJSON(
      name,
      pathToFileURL(path.join(cwd, 'index.js')),
    );
  } catch (error: unknown) {
    // Missing packages are reported with a dedicated error below.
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

  // Resolve symlinks (e.g. pnpm store links) so folders copy as directories.
  return realpath(path.dirname(packageJson));
}

/**
 * Splits a source into the base folder it resolves against and its inner path.
 *
 * @param source - The source as given on the command line.
 * @param cwd - The folder that relative paths resolve against.
 * @returns The base folder, inner path or glob, and whether it is confined.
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
 * Checks that a confined source path and its nested entries stay inside the
 * resolved package folder after resolving symbolic links.
 *
 * @param base - The real path of the package folder.
 * @param candidate - The candidate file or folder path to verify.
 * @param pattern - The original source pattern for error reporting.
 */
async function assertConfinedRealpath(
  base: string,
  candidate: string,
  pattern: string,
): Promise<void> {
  const real = await realpath(candidate);

  if (!isInside(base, real)) {
    throw new Error(`Source path leaves its package: ${pattern}`);
  }

  const realStats = await stat(real);

  if (!realStats.isDirectory()) {
    return;
  }

  const entries = await readdir(candidate, { withFileTypes: true });

  for (const entry of entries) {
    await assertConfinedRealpath(
      base,
      path.join(candidate, entry.name),
      pattern,
    );
  }
}

/**
 * Resolves source paths, glob patterns, and `npm:` paths into existing paths.
 *
 * @param patterns - The source paths, glob patterns, or `npm:` paths.
 * @param cwd - The folder they resolve against.
 * @returns The absolute source paths, without duplicates.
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
      if (isConfined) {
        await assertConfinedRealpath(base, match, pattern);
      }

      sources.add(match);
    }

    if (matches.length > 0 || GLOB_PATTERN_REGEX.test(inner)) {
      continue;
    }

    if ((await statIfExists(resolved)) === undefined) {
      throw new Error(`Source path does not exist: ${pattern}`);
    }

    if (isConfined) {
      await assertConfinedRealpath(base, resolved, pattern);
    }

    sources.add(resolved);
  }

  return [...sources];
}

/**
 * Resolves target paths and glob patterns into target folder paths.
 *
 * @param patterns - The target folder paths or glob patterns.
 * @param cwd - The folder they resolve against.
 * @returns The absolute target folder paths, without duplicates.
 */
async function resolveTargetFolders(
  patterns: readonly string[],
  cwd: string,
): Promise<string[]> {
  const folders = new Set<string>();

  for (const pattern of patterns) {
    const isGlob = GLOB_PATTERN_REGEX.test(pattern);
    const matches = await expand(pattern, cwd);

    for (const match of matches) {
      const stats = await statIfExists(match);

      if (stats?.isDirectory() === true) {
        folders.add(match);
      } else if (!isGlob && stats !== undefined) {
        throw new Error(`Target path is not a directory: ${pattern}`);
      }
    }

    if (isGlob || matches.length > 0) {
      continue;
    }

    const literal = path.resolve(cwd, pattern);
    const literalStats = await statIfExists(literal);

    if (literalStats !== undefined && !literalStats.isDirectory()) {
      throw new Error(`Target path is not a directory: ${pattern}`);
    }

    folders.add(literal);
  }

  return [...folders];
}

/**
 * Plans the copy operations for the given source and target patterns without
 * writing any files.
 *
 * @param sourcePatterns - The source paths, glob patterns, or `npm:` paths.
 * @param targetPatterns - The target folder paths or glob patterns.
 * @param options - The folder that relative paths resolve against.
 * @returns The deduplicated copy operations.
 */
export async function planCopies(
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
        operations.push({ destination, source });
      }
    }
  }

  // Concurrent writes would race on exact collisions or overlapping trees.
  const planned: CopyOperation[] = [];

  for (const operation of operations) {
    const conflict = planned.find(
      (existing) =>
        isInside(existing.destination, operation.destination) ||
        isInside(operation.destination, existing.destination),
    );

    if (conflict !== undefined) {
      if (conflict.destination === operation.destination) {
        if (conflict.source !== operation.source) {
          throw new Error(
            `Sources ${conflict.source} and ${operation.source} both copy to ${operation.destination}`,
          );
        }

        continue;
      }

      throw new Error(
        `Destinations ${conflict.destination} and ${operation.destination} overlap`,
      );
    }

    planned.push(operation);
  }

  return planned;
}

/**
 * Tells whether a destination path matches its source path recursively.
 *
 * @param source - The source file or folder path.
 * @param destination - The destination file or folder path.
 * @returns `true` when the destination exists and has identical contents.
 */
async function isSamePath(
  source: string,
  destination: string,
): Promise<boolean> {
  const [sourceStats, destStats] = await Promise.all([
    stat(source),
    statIfExists(destination),
  ]);

  if (destStats === undefined) {
    return false;
  }

  if (sourceStats.isDirectory()) {
    if (!destStats.isDirectory()) {
      return false;
    }

    const entries = await readdir(source, { withFileTypes: true });
    const results = await Promise.all(
      entries.map((entry) =>
        isSamePath(
          path.join(source, entry.name),
          path.join(destination, entry.name),
        ),
      ),
    );

    return results.every(Boolean);
  }

  if (destStats.isDirectory() || sourceStats.size !== destStats.size) {
    return false;
  }

  const [sourceBytes, destBytes] = await Promise.all([
    // The person who runs the script names the files, and could read them
    // anyway. Paths inside npm packages cannot leave the package.
    // nosec: AIK_ts_generic_path_traversal
    readFile(source),
    // The target folder is also named by the person who runs the script.
    // nosec: AIK_ts_generic_path_traversal
    readFile(destination),
  ]);

  return sourceBytes.equals(destBytes);
}

/**
 * Checks which planned copy operations have missing or outdated destinations.
 *
 * @param operations - The planned copy operations.
 * @returns The operations whose destination is missing or differs from source.
 */
export async function checkCopies(
  operations: readonly CopyOperation[],
): Promise<CopyOperation[]> {
  const matches = await Promise.all(
    operations.map(({ destination, source }) =>
      isSamePath(source, destination),
    ),
  );

  return operations.filter((_, index) => matches[index] !== true);
}

/**
 * Copies each planned operation to disk, creating missing target folders.
 *
 * @param operations - The operations to write.
 */
async function applyCopies(
  operations: readonly CopyOperation[],
): Promise<void> {
  await Promise.all(
    operations.map(async ({ destination, source }) => {
      const [sourceStats, destStats] = await Promise.all([
        stat(source),
        statIfExists(destination),
      ]);

      if (
        destStats !== undefined &&
        sourceStats.isDirectory() !== destStats.isDirectory()
      ) {
        await rm(destination, { force: true, recursive: true });
      }

      await mkdir(path.dirname(destination), { recursive: true });
      await cp(source, destination, { force: true, recursive: true });
    }),
  );
}

/**
 * Copies each source file or folder into each target folder, replacing the
 * files that already exist there.
 *
 * @param sourcePatterns - The source paths, glob patterns, or `npm:` paths.
 * @param targetPatterns - The target folder paths or glob patterns.
 * @param options - The folder that relative paths resolve against.
 * @returns The copies that were made, empty when nothing matched.
 */
export async function copyFiles(
  sourcePatterns: readonly string[],
  targetPatterns: readonly string[],
  options: CopyFilesOptions = {},
): Promise<CopyOperation[]> {
  const operations = await planCopies(sourcePatterns, targetPatterns, options);
  await applyCopies(operations);
  return operations;
}

/**
 * Checks or copies files from command-line arguments and prints the result.
 *
 * @param args - The arguments of the command line.
 * @param options - The folder that relative paths resolve against.
 * @returns The exit code: 1 when missing required options or outdated on check.
 */
export async function run(
  args: readonly string[],
  options: CopyFilesOptions = {},
): Promise<number> {
  const { values } = parseArgs({
    args: [...args],
    options: {
      fix: { default: false, type: 'boolean' },
      from: { multiple: true, short: 'f', type: 'string' },
      help: { default: false, short: 'h', type: 'boolean' },
      to: { multiple: true, short: 't', type: 'string' },
    },
  });

  if (values.help) {
    console.log(FCP_HELP);
    return 0;
  }

  const from = values.from ?? [];
  const to = values.to ?? [];

  if (from.length === 0 || to.length === 0) {
    console.error(`fcp: --from and --to are required.\n\n${FCP_HELP}`);
    return 1;
  }

  const operations = await planCopies(from, to, options);

  if (operations.length === 0) {
    console.warn('fcp: no source or target folder matched.');
    return 0;
  }

  if (values.fix) {
    await applyCopies(operations);
    for (const { destination, source } of operations) {
      console.log(`Copied: ${source} -> ${destination}`);
    }
    return 0;
  }

  const outdated = await checkCopies(operations);

  if (outdated.length === 0) {
    console.log(`Up to date (${operations.length}).`);
    return 0;
  }

  console.error(
    `Outdated:\n  ${outdated.map(({ destination, source }) => `${source} -> ${destination}`).join('\n  ')}`,
  );
  console.error('Run this script again with --fix to update.');
  return 1;
}

if (import.meta.main) {
  try {
    process.exitCode = await run(process.argv.slice(2));
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  }
}

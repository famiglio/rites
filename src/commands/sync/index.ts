/**
 * @file The `rites sync` command: copies source files or folders, given as
 * paths or glob patterns, or as `npm:` paths inside installed packages, into
 * each target folder.
 */

import { parseArgs } from 'node:util';

import { print } from '../../output/print.js';
import { printError } from '../../output/print-error.js';
import { printSuccess } from '../../output/print-success.js';
import { printWarning } from '../../output/print-warning.js';
import { copyFiles } from './copy-files.js';
import { planCopies } from './plan-copies.js';
import { previewCopies } from './preview-copies.js';
import { splitPatterns } from './split-patterns.js';
import { SYNC_HELP } from './sync-help.js';
import { runSyncVersion } from './version/index.js';

/**
 * Runs the `sync` command with its arguments, and prints each copy.
 * With `--dry-run`, prints what the copies would do, and copies nothing.
 *
 * @param args - The arguments after `sync`.
 * @returns The exit code.
 */
export async function runSync(args: readonly string[]): Promise<number> {
  // `version` is a command of its own, with other options.
  if (args[0] === 'version') {
    return runSyncVersion(args.slice(1));
  }

  const { values } = parseArgs({
    args: [...args],
    options: {
      origin: { type: 'string', short: 'o', multiple: true },
      dest: { type: 'string', short: 'd', multiple: true },
      'dry-run': { type: 'boolean' },
      help: { type: 'boolean', short: 'h' },
    },
  });

  if (values.help === true) {
    print(SYNC_HELP);

    return 0;
  }

  // Each option can come more than once, and each value can be a list.
  const origin = (values.origin ?? []).flatMap((value) => splitPatterns(value));
  const dest = (values.dest ?? []).flatMap((value) => splitPatterns(value));

  if (origin.length === 0 || dest.length === 0) {
    printError(`rites sync: --origin and --dest are required.\n\n${SYNC_HELP}`);

    return 1;
  }

  // Copy, or only look at what the copies would do.
  const isDryRun = values['dry-run'] === true;
  const operations = isDryRun
    ? await planCopies(origin, dest)
    : await copyFiles(origin, dest);

  if (operations.length === 0) {
    printWarning('rites sync: no source or target folder matched.');

    return 0;
  }

  if (isDryRun) {
    const changes = await previewCopies(operations);

    for (const { source, destination, isReplacement } of changes) {
      print(
        `Would ${isReplacement ? 'replace' : 'create'}: ${source} -> ${destination}`,
      );
    }

    print('Dry run: nothing was copied.');

    return 0;
  }

  for (const { source, destination } of operations) {
    printSuccess(`Copied: ${source} -> ${destination}`);
  }

  return 0;
}

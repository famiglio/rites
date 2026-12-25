/**
 * @file The `rites sync version plugin` command: compares the version of every
 * agent plugin manifest in the current folder with the one of `package.json`,
 * which the release tool writes. Checks by default; writes the version in the
 * manifests with `--fix`.
 */

import { parseArgs } from 'node:util';

import { print } from '../../../../output/print.js';
import { printError } from '../../../../output/print-error.js';
import { printHint } from '../../../../output/print-hint.js';
import { printSuccess } from '../../../../output/print-success.js';
import { printWarning } from '../../../../output/print-warning.js';
import { hasManifest } from './has-manifest.js';
import { type ManifestFile, MANIFESTS } from './manifests.js';
import { readFields } from './read-fields.js';
import { setVersion } from './set-version.js';
import { SYNC_VERSION_PLUGIN_HELP } from './sync-version-plugin-help.js';
import { writeManifestText } from './write-manifest-text.js';

/**
 * Runs the `sync version plugin` command with its arguments: checks the
 * manifests in the current folder, or updates them with `--fix`, and prints
 * the result.
 *
 * @param args - The arguments after `rites sync version plugin`.
 * @returns The exit code: 1 when a manifest has another version, and keeps it.
 */
export function runSyncVersionPlugin(args: readonly string[]): number {
  // 1. Read the command line.
  const { values } = parseArgs({
    args: [...args],
    options: {
      fix: { default: false, type: 'boolean' },
      help: { default: false, short: 'h', type: 'boolean' },
    },
  });
  if (values.help) {
    print(SYNC_VERSION_PLUGIN_HELP);

    return 0;
  }

  // 2. Read the version that the manifests must have.
  const { version } = readFields('package.json');
  if (typeof version !== 'string' || version === '') {
    throw new Error('package.json must have a version, such as "1.4.0".');
  }

  // 3. Find the manifests of this project.
  const present: ManifestFile[] = [];
  const missing: ManifestFile[] = [];
  for (const file of MANIFESTS) {
    if (hasManifest(file)) {
      present.push(file);
    } else {
      missing.push(file);
    }
  }
  if (present.length === 0) {
    throw new Error(
      `No plugin manifest found in the current folder. Expected ${MANIFESTS.join(' or ')}.`,
    );
  }
  for (const file of missing) {
    printWarning(
      `Skipping ${file}, which does not exist in the current folder.`,
    );
  }

  // 4. Find the ones with another version.
  const outdated = present
    .map((file) => ({
      fields: readFields(file),
      file,
    }))
    .filter(({ fields }) => fields['version'] !== version);
  if (outdated.length === 0) {
    printSuccess(`Every plugin manifest has version ${version}.`);
    return 0;
  }

  const changes = outdated
    .map(
      ({ fields, file }) =>
        `${file}: ${String(fields['version'] ?? 'missing')} -> ${version}`,
    )
    .join('\n  ');

  // 5. Say what is different, or correct it.
  if (!values.fix) {
    printError(`Different from package.json:\n  ${changes}`);
    printHint('Run this command again with --fix to update.');
    return 1;
  }
  for (const { fields, file } of outdated) {
    const text = JSON.stringify(setVersion(fields, version), undefined, 2);
    writeManifestText(file, `${text}\n`);
  }
  printSuccess(`Updated:\n  ${changes}`);
  return 0;
}

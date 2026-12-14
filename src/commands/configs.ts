/**
 * @file The `rites configs` command: `rites configs <name> --validate` checks
 * a configuration file in the current folder with its own validator, shows
 * its report, and exits with its exit code: `.coderabbit.yaml` with the
 * CodeRabbit CLI, and the Renovate configuration with
 * `renovate-config-validator`, through `pnpm dlx`. Stops first when the
 * program it needs is not installed. Runs `coderabbit` or `pnpm`.
 * `rites configs coderabbit --create` writes a basic `.coderabbit.yaml` in
 * the current folder, and never replaces an existing one.
 */

import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { parseArgs } from 'node:util';

import { print, printError, printSuccess } from '../output.js';
import type { Program } from '../run-program.js';
import { assertInstalled, runProgramInTerminal } from '../run-program.js';

/**
 * How to validate one configuration.
 */
interface Validator {
  /**
  The program that runs the validator.
  */
  program: Program;
  /**
  Its arguments.
  */
  args: readonly string[];
}

/**
 * The validators, by configuration name.
 */
const VALIDATORS: ReadonlyMap<string, Validator> = new Map([
  ['coderabbit', { program: 'coderabbit', args: ['config', 'validate'] }],
  [
    'renovate',
    {
      program: 'pnpm',
      args: [
        'dlx',
        // The packages of renovate whose install scripts may run (DP-3).
        '--allow-build=core-js-pure,dtrace-provider,protobufjs,re2',
        '--package',
        'renovate',
        'renovate-config-validator',
        '--strict',
      ],
    },
  ],
]);

/**
 * The file that `rites configs coderabbit --create` writes.
 */
export const CODERABBIT_FILE = '.coderabbit.yaml';

/**
 * The basic `.coderabbit.yaml` that `--create` writes: the v3 schema, the
 * organization defaults, the project's standards as review guidelines
 * (PR-13), and no review of lock files and build and test output.
 */
export const CODERABBIT_TEMPLATE: string = `# yaml-language-server: $schema=https://www.coderabbit.ai/integrations/schema.v3.json
# CodeRabbit configuration.
# Docs: https://docs.coderabbit.ai/reference/configuration-v3
# The organization defaults apply first. This file adds the settings of the
# repository, which are merged with the organization ones.
version: 3
language: en-US
inheritance: true

reviews:
  behavior:
    profile: assertive

    # Skip generated files. Every pattern is an exclusion, so the list never
    # turns into an allowlist.
    path_filters:
      # Lock files.
      - '!pnpm-lock.yaml'
      - '!uv.lock'
      # Build and test outputs.
      - '!**/dist/**'
      - '!**/coverage/**'
      - '!**/*.tsbuildinfo'
      - '!**/*.log'
      - '!.DS_Store'

    # The agent files, the adopted standards and the ADRs are the source of
    # truth for the conventions, so every review checks the changes against
    # them.
    code_guidelines:
      enabled: true
      filePatterns:
        - '**/AGENTS.md'
        - '**/CLAUDE.md'
        - '**/GEMINI.md'
        - files: 'docs/standards/*.md'
          applyTo: '**'
        - files: 'docs/adr/*.md'
          applyTo: '**'

  auto_review:
    enabled: true
    drafts: true
    incremental_review: true

  output:
    review_details: true

  tools:
    gitleaks:
      enabled: true
    actionlint:
      enabled: true
    zizmor:
      enabled: true
    shellcheck:
      enabled: true
    yamllint:
      enabled: true
    osvScanner:
      enabled: true
    # Prettier formats Markdown; markdownlint's line-length rules conflict with it.
    markdownlint:
      enabled: false
`;

/**
 * The help text of the `configs` command.
 */
export const CONFIGS_HELP: string = [
  'Usage: rites configs <coderabbit | renovate> --validate',
  '       rites configs coderabbit --create',
  '',
  'Checks a configuration file in the current folder with its own validator,',
  'and exits with 1 when it is invalid or missing:',
  '',
  '  coderabbit  .coderabbit.yaml, with the CodeRabbit CLI (coderabbit)',
  '  renovate    The Renovate configuration, with renovate-config-validator',
  '              --strict, through pnpm dlx',
  '',
  'Stops when the program it needs is not installed.',
  '',
  'With --create, writes a basic .coderabbit.yaml in the current folder, and',
  'exits with 1 when the file already exists.',
  '',
  'Options:',
  '  --validate  Check the configuration file',
  '  --create    Write a basic configuration file (coderabbit only)',
  '  -h, --help  Show this help',
].join('\n');

/**
 * Tells whether a caught value is a Node.js error with the given code.
 *
 * @param error - The caught value.
 * @param code - The error code, such as `EEXIST`.
 * @returns Whether the value is an `Error` with that code.
 */
function hasCode(error: unknown, code: string): boolean {
  return error instanceof Error && 'code' in error && error.code === code;
}

/**
 * Writes `CODERABBIT_TEMPLATE` to `.coderabbit.yaml` in a folder, unless the
 * file already exists.
 *
 * @param folder - The folder to write the file in.
 * @returns The exit code: 0 when the file was written, 1 when it exists.
 */
async function createCoderabbitConfig(folder: string): Promise<number> {
  const file = path.join(folder, CODERABBIT_FILE);

  try {
    // The `wx` flag fails when the file exists, so it is never replaced.
    await writeFile(file, CODERABBIT_TEMPLATE, { flag: 'wx' });
  } catch (error: unknown) {
    if (hasCode(error, 'EEXIST')) {
      printError(
        `rites configs coderabbit: ${CODERABBIT_FILE} already exists, and was not changed.`,
      );

      return 1;
    }

    throw new Error(`Could not write ${CODERABBIT_FILE}`, { cause: error });
  }

  printSuccess(
    `Wrote ${CODERABBIT_FILE}. Check it with: rites configs coderabbit --validate`,
  );

  return 0;
}

/**
 * Runs the `configs` command with its arguments.
 *
 * @param args - The arguments after `configs`.
 * @returns The exit code: the one of the validator, or 1 for a usage error.
 */
export async function runConfigs(args: readonly string[]): Promise<number> {
  const { values, positionals } = parseArgs({
    args: [...args],
    allowPositionals: true,
    options: {
      validate: { type: 'boolean' },
      create: { type: 'boolean' },
      help: { type: 'boolean', short: 'h' },
    },
  });

  if (values.help === true) {
    print(CONFIGS_HELP);

    return 0;
  }

  const [name, ...extra] = positionals;
  const validator = name === undefined ? undefined : VALIDATORS.get(name);

  if (validator === undefined || extra.length > 0) {
    printError(
      `rites configs: ${name === undefined ? 'name the configuration' : `unknown configuration "${positionals.join(' ')}"`}.\n\n${CONFIGS_HELP}`,
    );

    return 1;
  }

  const isCreate = values.create === true;
  const isValidate = values.validate === true;

  if (isCreate && isValidate) {
    printError(
      `rites configs ${name}: use --create or --validate, not both.\n\n${CONFIGS_HELP}`,
    );

    return 1;
  }

  if (isCreate) {
    if (name !== 'coderabbit') {
      printError(
        `rites configs ${name}: --create works only with coderabbit.\n\n${CONFIGS_HELP}`,
      );

      return 1;
    }

    return createCoderabbitConfig(process.cwd());
  }

  if (!isValidate) {
    printError(
      `rites configs ${name}: name what to do, such as --validate.\n\n${CONFIGS_HELP}`,
    );

    return 1;
  }

  assertInstalled(`configs ${name}`, [validator.program]);

  // The validator prints its own report, in its own colors.
  return runProgramInTerminal(validator.program, validator.args, process.cwd());
}

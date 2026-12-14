/**
 * @file Shows, and writes with `write`, the ruleset file
 * `.github/rulesets/protect-default-branch.json` that `buildRuleset` builds
 * from the workflows. Keeps the order of the checks of the current file, and
 * formats the file with the Prettier of the repository when it has one.
 * Reads the workflows and the ruleset file; with `write`, writes the file.
 */

import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

import { buildRuleset, readWorkflows } from './build-ruleset.js';
import type { RulesetConfig } from './ruleset-config.js';
import { parseRulesetConfig } from './ruleset-config.js';

/**
 * The path of the ruleset file, from the repository root.
 */
export const RULESET_FILE = '.github/rulesets/protect-default-branch.json';

/**
 * What `writeRulesetFile` needs.
 */
export interface WriteRulesetOptions {
  /**
  The repository root.
  */
  root: string;
  /**
  Whether to write the file, instead of only showing it.
  */
  write: boolean;
  /**
  Prints a line of the output.
  */
  log: (message: string) => void;
  /**
  Prints a success, such as an up-to-date file. Defaults to `log`.
  */
  success?: (message: string) => void;
  /**
  Prints a warning.
  */
  warn: (message: string) => void;
}

/**
 * What `writeRulesetFile` found.
 */
export interface WriteRulesetResult {
  /**
  Whether the file already held the ruleset, so nothing had to change.
  */
  isUpToDate: boolean;
}

/**
 * Formats a text the way the Prettier of a repository does.
 */
type Formatter = (text: string, file: string) => Promise<string>;

/**
 * The part of the Prettier API that the ruleset file needs.
 */
interface PrettierApi {
  /**
  Formats a text with the given options.
  */
  format: (text: string, options: object) => Promise<string>;
  /**
  Finds the Prettier configuration of a file.
  */
  resolveConfig: (file: string) => Promise<object | null>;
}

/**
 * Tells whether a module is the Prettier API.
 *
 * @param value - The loaded module, or its default export.
 * @returns `true` when it has `format` and `resolveConfig`.
 */
function isPrettierApi(value: unknown): value is PrettierApi {
  return (
    typeof value === 'object' &&
    value !== null &&
    'format' in value &&
    typeof value.format === 'function' &&
    'resolveConfig' in value &&
    typeof value.resolveConfig === 'function'
  );
}

/**
 * Loads the Prettier installed in a repository, with its configuration.
 *
 * @param root - The repository root.
 * @returns The formatter, or `undefined` when the repository has no Prettier.
 */
async function loadPrettier(root: string): Promise<Formatter | undefined> {
  let entry: string;

  try {
    entry = createRequire(path.join(root, 'package.json')).resolve('prettier');
  } catch (error: unknown) {
    // A repository without Prettier gets the plain JSON of JSON.stringify.
    if (
      error instanceof Error &&
      'code' in error &&
      error.code === 'MODULE_NOT_FOUND'
    ) {
      return undefined;
    }

    throw error;
  }

  // `require.resolve` finds the CommonJS entry, whose API is the default
  // export once imported.
  const loaded: unknown = await import(pathToFileURL(entry).href);
  const prettier =
    typeof loaded === 'object' && loaded !== null && 'default' in loaded
      ? loaded.default
      : loaded;

  if (!isPrettierApi(prettier)) {
    return undefined;
  }

  return async (text, file) =>
    prettier.format(text, {
      ...(await prettier.resolveConfig(file)),
      filepath: file,
    });
}

/**
 * Orders the required checks of a built ruleset like those of the current
 * file, and puts the new ones after them, so a rewrite changes only what
 * changed.
 *
 * @param built - The ruleset built from the workflows.
 * @param current - The ruleset of the current file.
 * @returns The built ruleset, with its checks in that order.
 */
function keepCheckOrder(
  built: RulesetConfig,
  current: RulesetConfig,
): RulesetConfig {
  const order = current.rules.flatMap((rule) =>
    rule.type === 'required_status_checks'
      ? rule.parameters.required_status_checks.map((check) => check.context)
      : [],
  );
  const rank = (context: string): number => {
    const index = order.indexOf(context);

    return index === -1 ? order.length : index;
  };

  return {
    ...built,
    rules: built.rules.map((rule) =>
      rule.type === 'required_status_checks'
        ? {
            ...rule,
            parameters: {
              ...rule.parameters,
              required_status_checks:
                rule.parameters.required_status_checks.toSorted(
                  (a, b) => rank(a.context) - rank(b.context),
                ),
            },
          }
        : rule,
    ),
  };
}

/**
 * Compares two texts line by line.
 *
 * @param before - The current text.
 * @param after - The new text.
 * @returns The lines that change, with `-` before a removed line and `+`
 * before an added one.
 */
export function diffLines(before: string, after: string): string[] {
  const a = before.split('\n');
  const b = after.split('\n');
  // lengths[i][j] is the longest common sequence of a[i..] and b[j..].
  const lengths = Array.from({ length: a.length + 1 }, () =>
    Array.from({ length: b.length + 1 }, () => 0),
  );

  for (let i = a.length - 1; i >= 0; i -= 1) {
    for (let j = b.length - 1; j >= 0; j -= 1) {
      lengths[i]![j] =
        a[i] === b[j]
          ? lengths[i + 1]![j + 1]! + 1
          : Math.max(lengths[i + 1]![j]!, lengths[i]![j + 1]!);
    }
  }

  const lines: string[] = [];
  let i = 0;
  let j = 0;

  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) {
      i += 1;
      j += 1;
    } else if (
      j < b.length &&
      (i === a.length || lengths[i]![j + 1]! >= lengths[i + 1]![j]!)
    ) {
      lines.push(`+ ${b[j]}`);
      j += 1;
    } else {
      lines.push(`- ${a[i]}`);
      i += 1;
    }
  }

  return lines;
}

/**
 * Reads the current ruleset file.
 *
 * @param file - The absolute path of the file.
 * @returns Its text, or `undefined` when it does not exist.
 */
async function readCurrent(file: string): Promise<string | undefined> {
  try {
    return await readFile(file, 'utf8');
  } catch (error: unknown) {
    // A repository without the file gets a new one.
    if (error instanceof Error && 'code' in error && error.code === 'ENOENT') {
      return undefined;
    }

    throw error;
  }
}

/**
 * Builds the ruleset file from the workflows, shows how it differs from the
 * current file, and writes it with `write`.
 *
 * @param options - The repository, whether to write, and the output.
 * @returns Whether the file was already up to date.
 * @throws {Error} When a workflow cannot be read or parsed.
 */
export async function writeRulesetFile(
  options: WriteRulesetOptions,
): Promise<WriteRulesetResult> {
  const { root, write, log, warn } = options;
  const success = options.success ?? log;
  const file = path.join(root, RULESET_FILE);
  const built = buildRuleset(await readWorkflows(root));

  for (const message of built.warnings) {
    warn(message);
  }

  const currentText = await readCurrent(file);
  let ruleset = built.ruleset;

  if (currentText !== undefined) {
    try {
      ruleset = keepCheckOrder(
        ruleset,
        parseRulesetConfig(currentText, RULESET_FILE),
      );
    } catch (error: unknown) {
      if (!(error instanceof Error)) {
        throw error;
      }

      // The new file replaces a broken one: say so, and go on.
      warn(`${error.message} It will be replaced.`);
    }
  }

  const json = `${JSON.stringify(ruleset, undefined, 2)}\n`;
  const format = await loadPrettier(root);
  const text = format === undefined ? json : await format(json, file);

  if (text === currentText) {
    success(`${RULESET_FILE} is up to date.`);

    return { isUpToDate: true };
  }

  if (currentText === undefined) {
    log(`${write ? 'Writing' : 'Would write'} ${RULESET_FILE}:\n`);
    log(text.trimEnd());
  } else {
    log(`${write ? 'Changing' : 'Would change'} ${RULESET_FILE}:\n`);
    log(diffLines(currentText, text).join('\n'));
  }

  if (write) {
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, text);
    success(`\nWrote ${RULESET_FILE}.`);
  }

  return { isUpToDate: false };
}

/**
 * @file Reads the options of `rites sync version pnpm`.
 */

import { parseArgs } from 'node:util';

/**
 * The parsed options of the command line.
 */
interface CommandOptions {
  readonly allowMajor: boolean;
  readonly fix: boolean;
  readonly help: boolean;
  readonly json: boolean;
}

/**
 * Reads the options of the command line.
 *
 * @param args - The arguments after `rites sync version pnpm`.
 * @returns The parsed options, with defaults applied.
 */
export function parseOptions(args: readonly string[]): CommandOptions {
  const { values } = parseArgs({
    args: [...args],
    options: {
      'allow-major': { default: false, type: 'boolean' },
      fix: { default: false, type: 'boolean' },
      help: { default: false, short: 'h', type: 'boolean' },
      json: { default: false, type: 'boolean' },
    },
  });
  return {
    allowMajor: values['allow-major'],
    fix: values.fix,
    help: values.help,
    json: values.json,
  };
}

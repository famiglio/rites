/**
 * @file Prints how to do a magic rite, in an interactive terminal.
 */

import { randomInt } from 'node:crypto';
import process from 'node:process';

import { RITE_SENTENCES } from './rite-sentences.js';

/**
 * Prints one of the sentences on the standard error when it is a terminal, and
 * nothing when it is piped or redirected. The standard output has only the
 * results.
 */
export function printRiteSentence(): void {
  if (process.stderr.isTTY !== true) return;

  console.error(`${RITE_SENTENCES[randomInt(RITE_SENTENCES.length)]}\n`);
}

/**
 * @file Prints the header in an interactive terminal.
 */

import process from 'node:process';

import { headerText } from './header-text.js';
import { paint } from './paint.js';

/**
 * Prints the header, in purple, on the standard error when it is a terminal,
 * and nothing when it is piped or redirected. The standard output has only the
 * results.
 */
export function printHeader(): void {
  if (process.stderr.isTTY === true) {
    console.error(paint('purple', `${headerText()}\n`, process.stderr));
  }
}

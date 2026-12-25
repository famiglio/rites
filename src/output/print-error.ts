/**
 * @file Prints an error.
 */

import process from 'node:process';

import { addEmoji } from './add-emoji.js';
import { paint } from './paint.js';

/**
 * Prints an error, in red, on the standard error. The text says what failed,
 * so that it does not depend on its color (AX-8).
 *
 * @param message - The text to print.
 */
export function printError(message: string): void {
  console.error(paint('red', addEmoji('❌', message), process.stderr));
}

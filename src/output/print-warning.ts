/**
 * @file Prints a warning.
 */

import process from 'node:process';

import { addEmoji } from './add-emoji.js';
import { paint } from './paint.js';

/**
 * Prints a warning, in orange, on the standard error. The text says it is a
 * warning, so that it does not depend on its color (AX-8).
 *
 * @param message - The text to print.
 */
export function printWarning(message: string): void {
  console.warn(paint('orange', addEmoji('⚠️', message), process.stderr));
}

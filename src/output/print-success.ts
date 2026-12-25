/**
 * @file Prints a success message.
 */

import process from 'node:process';

import { addEmoji } from './add-emoji.js';
import { paint } from './paint.js';

/**
 * Prints a success message, in green, on the standard output.
 *
 * @param message - The text to print.
 */
export function printSuccess(message: string): void {
  console.log(paint('green', addEmoji('✅', message), process.stdout));
}

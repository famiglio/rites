/**
 * @file Prints what to do next.
 */

import { addEmoji } from './add-emoji.js';

/**
 * Prints what to do after an error, on the standard error.
 *
 * @param message - The text to print.
 */
export function printHint(message: string): void {
  console.error(addEmoji('💡', message));
}

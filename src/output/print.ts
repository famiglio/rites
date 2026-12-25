/**
 * @file Prints normal output.
 */

import process from 'node:process';

import { paint } from './paint.js';

/**
 * Prints normal output, in purple, on the standard output.
 *
 * @param message - The text to print.
 */
export function print(message: string): void {
  console.log(paint('purple', message, process.stdout));
}

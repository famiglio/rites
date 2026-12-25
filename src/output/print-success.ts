/**
 * @file Prints a success message.
 */

import process from 'node:process';

import { paint } from './paint.js';

/**
 * Prints a success message, in green, on the standard output.
 *
 * @param message - The text to print.
 */
export function printSuccess(message: string): void {
  console.log(paint('green', message, process.stdout));
}

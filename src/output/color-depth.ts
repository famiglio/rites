/**
 * @file Finds how many colors a stream can show. Colors only a stream that
 * supports them (a terminal, or `FORCE_COLOR`), and never under `NO_COLOR`, so
 * piped output stays plain text. Reads the `NO_COLOR`, `FORCE_COLOR`,
 * `NODE_DISABLE_COLORS` and `TERM` environment variables.
 */

import process from 'node:process';
import { WriteStream } from 'node:tty';

import type { OutputStream } from './output-stream.js';

/**
 * Finds how many colors a stream can show.
 *
 * @param stream - The stream to write to.
 * @returns The color depth in bits: 1 for no color, 4, 8 or 24.
 */
export function colorDepth(stream: OutputStream): number {
  const isColorable =
    stream.isTTY === true || process.env['FORCE_COLOR'] !== undefined;

  // Node.js reads the depth from NO_COLOR, FORCE_COLOR, NODE_DISABLE_COLORS
  // and TERM, for any stream.
  return isColorable
    ? WriteStream.prototype.getColorDepth.call(stream, process.env)
    : 1;
}

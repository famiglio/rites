/**
 * @file Colors a text for a stream.
 */

import type { Color } from './color.js';
import { colorDepth } from './color-depth.js';
import type { OutputStream } from './output-stream.js';

/**
 * The escape code that starts a color sequence, `ESC`.
 */
const ANSI_ESCAPE = '\u{1B}';

/**
 * The escape codes of each color, by the color depth of the terminal: 24-bit,
 * 256 colors, and the 16 basic colors.
 */
const CODES: Readonly<Record<Color, Readonly<Record<24 | 8 | 4, string>>>> = {
  purple: { 24: '38;2;175;95;255', 8: '38;5;135', 4: '35' },
  red: { 24: '38;2;255;85;85', 8: '38;5;203', 4: '31' },
  orange: { 24: '38;2;255;165;0', 8: '38;5;214', 4: '33' },
  green: { 24: '38;2;95;215;95', 8: '38;5;77', 4: '32' },
};

/**
 * Colors a text for a stream, or leaves it plain when the stream shows no
 * color.
 *
 * @param color - One of the four colors of the output.
 * @param text - The text to color.
 * @param stream - The stream that the text goes to.
 * @returns The text, with the escape codes of the color when the stream
 * supports them.
 */
export function paint(
  color: Color,
  text: string,
  stream: OutputStream,
): string {
  // Leave the text plain when the stream shows no color.
  const depth = colorDepth(stream);

  if (depth < 4) {
    return text;
  }

  // Use the best version of the color that the terminal can show.
  const code = CODES[color][depth >= 24 ? 24 : depth >= 8 ? 8 : 4];

  // Color each line, so a pager or a terminal that wraps keeps the color.
  return text
    .split('\n')
    .map((line) =>
      line === '' ? line : `${ANSI_ESCAPE}[${code}m${line}${ANSI_ESCAPE}[39m`,
    )
    .join('\n');
}

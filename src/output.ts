/**
 * @file Prints the output of `rites` in color: purple for normal output, red
 * for errors, orange for warnings and green for success, with a candle and the
 * "Rites" header of figlet in an interactive terminal. Colors only a stream that supports them
 * (a terminal, or `FORCE_COLOR`), and never under `NO_COLOR`, so piped output
 * stays plain text. Reads the `NO_COLOR`, `FORCE_COLOR`,
 * `NODE_DISABLE_COLORS` and `TERM` environment variables.
 */

import process from 'node:process';
import { WriteStream } from 'node:tty';

import figlet from 'figlet';

/**
 * The colors of the output.
 */
export type Color = 'purple' | 'red' | 'orange' | 'green';

/**
 * A stream that the output writes to, such as `process.stdout`.
 */
export interface OutputStream {
  /**
  Whether the stream is a terminal.
  */
  isTTY?: boolean;
}

/**
 * The candle at the left of the header.
 */
const CANDLE = [
  '    ..',
  ' . .  . .',
  String.raw`. . /\ . .`,
  String.raw`. . \/. .`,
  '    ||',
  String.raw` ___||__(~\ `.trimEnd(),
  String.raw` \______/`,
];

/**
 * Writes the "Rites" header with figlet, in its Standard font, at the right of
 * a candle. The title is one line lower, so that it is in the middle.
 *
 * @returns The header, without the spaces at the end of its lines.
 */
export function headerText(): string {
  const title = [
    '',
    ...figlet.textSync('Rites', { font: 'Standard' }).split('\n'),
  ];
  const width = Math.max(...CANDLE.map((line) => line.length)) + 2;

  return CANDLE.map((line, index) =>
    `${line.padEnd(width)}${title[index] ?? ''}`.trimEnd(),
  ).join('\n');
}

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
  const depth = colorDepth(stream);

  if (depth < 4) {
    return text;
  }

  const code = CODES[color][depth >= 24 ? 24 : depth >= 8 ? 8 : 4];

  // Color each line, so a pager or a terminal that wraps keeps the color.
  return text
    .split('\n')
    .map((line) =>
      line === '' ? line : `${ANSI_ESCAPE}[${code}m${line}${ANSI_ESCAPE}[39m`,
    )
    .join('\n');
}

/**
 * Prints normal output, in purple, on the standard output.
 *
 * @param message - The text to print.
 */
export function print(message: string): void {
  console.log(paint('purple', message, process.stdout));
}

/**
 * Prints data for other tools as JSON on the standard output, without colors,
 * also under `FORCE_COLOR`.
 *
 * @param data - What to print.
 */
export function printJson(data: object): void {
  console.log(JSON.stringify(data, undefined, 2));
}

/**
 * Prints a success message, in green, on the standard output.
 *
 * @param message - The text to print.
 */
export function printSuccess(message: string): void {
  console.log(paint('green', message, process.stdout));
}

/**
 * Prints a warning, in orange, on the standard error. The text says it is a
 * warning, so that it does not depend on its color (AX-8).
 *
 * @param message - The text to print, with its `Warning:` prefix.
 */
export function printWarning(message: string): void {
  console.warn(paint('orange', message, process.stderr));
}

/**
 * Prints an error, in red, on the standard error. The text says what failed,
 * so that it does not depend on its color (AX-8).
 *
 * @param message - The text to print.
 */
export function printError(message: string): void {
  console.error(paint('red', message, process.stderr));
}

/**
 * Prints the "Rites" header, in purple, when the standard output is a
 * terminal, and nothing when it is piped or redirected.
 */
export function printHeader(): void {
  if (process.stdout.isTTY === true) {
    print(`${headerText()}\n`);
  }
}

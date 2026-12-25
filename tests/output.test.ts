/**
 * @file Tests of the colored output: the header, the escape codes for
 * each color depth, the plain text when color is off, and the stream and
 * color of each kind of message.
 */

import process from 'node:process';

import { afterEach, describe, expect, it, vi } from 'vitest';

import { headerText } from '../src/output/header-text.js';
import { paint } from '../src/output/paint.js';
import { print } from '../src/output/print.js';
import { printError } from '../src/output/print-error.js';
import { printHeader } from '../src/output/print-header.js';
import { printSuccess } from '../src/output/print-success.js';
import { printWarning } from '../src/output/print-warning.js';

const TTY = { isTTY: true };

/**
 * The escape code that starts a color sequence, `ESC`.
 */
const ANSI_ESCAPE = '\u{1B}';

/**
 * Wraps a text in the escape codes of a color, as the output writes them.
 *
 * @param code - The color code, such as `35` or `38;5;214`.
 * @param text - The text to color.
 * @returns The colored text.
 */
function ansi(code: string, text: string): string {
  return `${ANSI_ESCAPE}[${code}m${text}${ANSI_ESCAPE}[39m`;
}

const STDERR_TTY = Object.getOwnPropertyDescriptor(process.stderr, 'isTTY');

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();

  if (STDERR_TTY === undefined) {
    Reflect.deleteProperty(process.stderr, 'isTTY');
  } else {
    Object.defineProperty(process.stderr, 'isTTY', STDERR_TTY);
  }
});

/**
 * Makes the standard error look like a terminal, or not, for one test.
 *
 * @param isTTY - Whether it is a terminal.
 */
function setStderrTTY(isTTY: boolean): void {
  Object.defineProperty(process.stderr, 'isTTY', {
    configurable: true,
    value: isTTY,
  });
}

/**
 * Sets the color environment variables for one test.
 *
 * @param env - The variables to set; the others are removed.
 * @param env.FORCE_COLOR - The color level to force, such as `3` for 24-bit.
 * @param env.NO_COLOR - Any value turns the colors off.
 */
function colorEnv(env: { FORCE_COLOR?: string; NO_COLOR?: string }): void {
  vi.stubEnv('FORCE_COLOR', env.FORCE_COLOR);
  vi.stubEnv('NO_COLOR', env.NO_COLOR);
  vi.stubEnv('NODE_DISABLE_COLORS', undefined);
  vi.stubEnv('TERM', 'xterm-256color');
}

describe('paint', () => {
  it('leaves the text plain on a stream that is not a terminal', () => {
    colorEnv({});

    expect(paint('purple', 'rites', {})).toBe('rites');
  });

  it('leaves the text plain under NO_COLOR', () => {
    colorEnv({ NO_COLOR: '1' });

    expect(paint('purple', 'rites', TTY)).toBe('rites');
  });

  it.each([
    ['3', 'purple', ansi('38;2;175;95;255', 'rites')],
    ['2', 'orange', ansi('38;5;214', 'rites')],
    ['1', 'red', ansi('31', 'rites')],
    ['1', 'green', ansi('32', 'rites')],
  ] as const)(
    'uses the codes of FORCE_COLOR=%s for %s',
    (level, color, expected) => {
      colorEnv({ FORCE_COLOR: level });

      expect(paint(color, 'rites', {})).toBe(expected);
    },
  );

  it('colors each line, and leaves the empty lines plain', () => {
    colorEnv({ FORCE_COLOR: '1' });

    expect(paint('purple', 'a\n\nb', {})).toBe(
      `${ansi('35', 'a')}\n\n${ansi('35', 'b')}`,
    );
  });
});

describe('print functions', () => {
  it('print normal output and success on stdout, warnings and errors on stderr', () => {
    colorEnv({ FORCE_COLOR: '1' });
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});

    print('out');
    printSuccess('done');
    printWarning('Warning: careful');
    printError('rites: failed');

    expect(log.mock.calls).toEqual([[ansi('35', 'out')], [ansi('32', 'done')]]);
    expect(warn.mock.calls).toEqual([[ansi('33', 'Warning: careful')]]);
    expect(error.mock.calls).toEqual([[ansi('31', 'rites: failed')]]);
  });

  it('prints no header when stderr is not a terminal', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});

    setStderrTTY(false);
    printHeader();

    expect(error).not.toHaveBeenCalled();
  });

  it('prints the header when stderr is a terminal', () => {
    colorEnv({ NO_COLOR: '1' });
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});

    setStderrTTY(true);
    printHeader();

    expect(error.mock.calls[0]?.[0]).toContain(headerText());
  });
});

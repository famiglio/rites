/**
 * @file Tests of the colored output: the sentence, the escape codes for
 * each color depth, the plain text when color is off, and the stream and
 * color of each kind of message.
 */

import process from 'node:process';

import { afterEach, describe, expect, it, vi } from 'vitest';

import { paint } from '../src/output/paint.js';
import { print } from '../src/output/print.js';
import { printError } from '../src/output/print-error.js';
import { printHint } from '../src/output/print-hint.js';
import { printRiteSentence } from '../src/output/print-rite-sentence.js';
import { printSuccess } from '../src/output/print-success.js';
import { printWarning } from '../src/output/print-warning.js';
import { RITE_SENTENCES } from '../src/output/rite-sentences.js';

const TTY = { isTTY: true };

/**
 * The escape code that starts a color sequence, `ESC`.
 */
const ANSI_ESCAPE = '\u{1B}';

/**
 * Wraps a text in the escape codes of a color, as the output writes them.
 *
 * @param code - The color code, such as `31` or `38;5;214`.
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

    expect(paint('green', 'rites', {})).toBe('rites');
  });

  it('leaves the text plain under NO_COLOR', () => {
    colorEnv({ NO_COLOR: '1' });

    expect(paint('green', 'rites', TTY)).toBe('rites');
  });

  it.each([
    ['3', 'red', ansi('38;2;255;85;85', 'rites')],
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

    expect(paint('red', 'a\n\nb', {})).toBe(
      `${ansi('31', 'a')}\n\n${ansi('31', 'b')}`,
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
    printWarning('careful');
    printError('\nfailed');
    printHint('try again');

    expect(log.mock.calls).toEqual([['out'], [ansi('32', '✅ done')]]);
    expect(warn.mock.calls).toEqual([[ansi('33', '⚠️ careful')]]);
    expect(error.mock.calls).toEqual([
      [`\n${ansi('31', '❌ failed')}`],
      ['💡 try again'],
    ]);
  });

  it('prints no sentence when stderr is not a terminal', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});

    setStderrTTY(false);
    printRiteSentence();

    expect(error).not.toHaveBeenCalled();
  });

  it('prints one of the sentences when stderr is a terminal', () => {
    colorEnv({ NO_COLOR: '1' });
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});

    setStderrTTY(true);
    printRiteSentence();

    expect(error).toHaveBeenCalledOnce();
    expect(RITE_SENTENCES).toContain(
      String(error.mock.calls[0]?.[0]).trimEnd(),
    );
  });

  it('has sentences that fit in 80 columns', () => {
    for (const sentence of RITE_SENTENCES) {
      expect(sentence.length).toBeLessThanOrEqual(80);
    }
  });
});

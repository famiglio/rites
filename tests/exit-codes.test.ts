/**
 * @file Tests which exit code each kind of error gives, and its message.
 */

import { parseArgs } from 'node:util';

import { afterEach, describe, expect, it, vi } from 'vitest';

import { withExitCodes } from '../src/lib/exit-codes/with-exit-codes.js';

describe('withExitCodes', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it.each([0, 1])('keeps the code %i of the command', async (code) => {
    expect(await withExitCodes(() => code)).toBe(code);
    expect(await withExitCodes(() => Promise.resolve(code))).toBe(code);
  });

  it.each([
    ['an unknown option', ['--nope']],
    ['an unexpected argument', ['nope']],
    ['a value for a flag', ['--fix=yes']],
  ])('gives 2 for %s', async (_, args) => {
    const error = vi.spyOn(console, 'error').mockReturnValue();
    const command = (): number => {
      parseArgs({ args, options: { fix: { type: 'boolean' } } });
      return 0;
    };

    expect(await withExitCodes(command)).toBe(2);
    expect(error).toHaveBeenCalledWith(expect.stringMatching(/^❌ rites: /));
  });

  it('gives 3 for any other error, also from a promise', async () => {
    const error = vi.spyOn(console, 'error').mockReturnValue();

    expect(
      await withExitCodes(() => Promise.reject(new Error('no answer'))),
    ).toBe(3);
    expect(error).toHaveBeenCalledWith('❌ rites: no answer');
  });
});

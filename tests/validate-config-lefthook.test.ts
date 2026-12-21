/**
 * @file Tests of the `rites validate config lefthook` command: its output and
 * exit codes, with a fake validator.
 */

import { afterEach, describe, expect, it, vi } from 'vitest';

import { run } from '../src/commands/validate-config-lefthook.js';

describe('run', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('prints the report and exits with 0 when the configuration is valid', () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});

    expect(
      run({
        args: [],
        validate: () => ({ status: 0, stderr: '', stdout: 'all good' }),
      }),
    ).toBe(0);
    expect(log).toHaveBeenCalledWith('all good');
  });

  it('says the configuration is valid when lefthook prints nothing', () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});

    expect(
      run({
        args: [],
        validate: () => ({ status: 0, stderr: '', stdout: '' }),
      }),
    ).toBe(0);
    expect(log).toHaveBeenCalledWith('The Lefthook configuration is valid.');
  });

  it('prints the error, says how to fix it, and returns the exit code', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});

    expect(
      run({
        args: [],
        validate: () => ({
          status: 1,
          stderr: 'Error: yaml: line 1',
          stdout: '',
        }),
      }),
    ).toBe(1);
    expect(error.mock.calls).toEqual([
      ['Error: yaml: line 1'],
      ['Fix the errors above, then run this command again.'],
    ]);
  });

  it('returns 1 when a signal stopped lefthook', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});

    expect(
      run({
        args: [],
        validate: () => ({ status: null, stderr: '', stdout: '' }),
      }),
    ).toBe(1);
  });

  it('prints the help and does not validate with --help', () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});
    const validate = vi.fn();

    expect(run({ args: ['--help'], validate })).toBe(0);
    expect(validate).not.toHaveBeenCalled();
    expect(log).toHaveBeenCalledWith(
      expect.stringContaining('Usage: rites validate config lefthook'),
    );
  });

  it('refuses an unknown flag', () => {
    expect(() =>
      run({
        args: ['--fix'],
        validate: () => ({ status: 0, stderr: '', stdout: '' }),
      }),
    ).toThrow('--fix');
  });
});

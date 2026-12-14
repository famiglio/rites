/**
 * @file Tests of the `rites` command: the help, the version and an unknown
 * command, with the exit code and the output of each.
 */

import { readFileSync } from 'node:fs';

import { afterEach, describe, expect, it, vi } from 'vitest';

import { main } from '../src/cli.js';

const { version } = JSON.parse(
  readFileSync(new URL('../package.json', import.meta.url), 'utf8'),
) as { version: string };

describe('main', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('prints the version with --version and exits with 0', () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});

    expect(main(['--version'])).toBe(0);
    expect(log).toHaveBeenCalledWith(version);
  });

  it('prints the help without arguments and exits with 0', () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});

    expect(main([])).toBe(0);
    expect(log.mock.calls[0]?.[0]).toContain('Usage: rites');
  });

  it('prints the help with -h even with a command', () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});

    expect(main(['anything', '-h'])).toBe(0);
    expect(log.mock.calls[0]?.[0]).toContain('Usage: rites');
  });

  it('reports an unknown command and exits with 1', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});

    expect(main(['nope'])).toBe(1);
    expect(error).toHaveBeenCalledWith(
      'rites: unknown command "nope". Run "rites --help".',
    );
  });

  it('rejects an unknown option', () => {
    expect(() => main(['--nope'])).toThrow(/Unknown option/u);
  });
});

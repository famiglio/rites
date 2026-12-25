/**
 * @file Tests of the `rites validate configs` command: it runs every
 * configuration check, in parallel, with fake checks.
 */

import { afterEach, describe, expect, it, vi } from 'vitest';

import type { ConfigCommand } from '../src/commands/validate/config/config-commands.js';
import { runValidateConfigs } from '../src/commands/validate/configs/index.js';

describe('runValidateConfigs', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('runs every check and exits with 0 when all pass', async () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});
    const first = vi.fn().mockResolvedValue(0);
    const second = vi.fn().mockResolvedValue(0);

    expect(
      await runValidateConfigs(
        [],
        new Map([
          ['first', first],
          ['second', second],
        ]),
      ),
    ).toBe(0);
    expect(first).toHaveBeenCalledWith([]);
    expect(second).toHaveBeenCalledWith([]);
    expect(log).toHaveBeenCalledWith('✅ All 2 configuration checks passed.');
  });

  it('starts every check before awaiting any of them', async () => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
    let isSecondStarted = false;
    const first = async (): Promise<number> => {
      // With one check after the other, the second has not started yet.
      await Promise.resolve();
      expect(isSecondStarted).toBe(true);

      return 0;
    };
    const second = async (): Promise<number> => {
      isSecondStarted = true;

      return 0;
    };

    expect(
      await runValidateConfigs(
        [],
        new Map([
          ['first', first],
          ['second', second],
        ]),
      ),
    ).toBe(0);
  });

  it('exits with 1 and names the checks that failed', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});

    expect(
      await runValidateConfigs(
        [],
        new Map([
          ['passes', () => 0],
          ['fails', () => 1],
        ]),
      ),
    ).toBe(1);
    expect(error).toHaveBeenCalledWith(
      '❌ 1 of 2 configuration checks failed: fails.',
    );
  });

  it('reports a check that throws as failed, and keeps the others', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const other = vi.fn((): number => 0);

    expect(
      await runValidateConfigs(
        [],
        new Map<string, ConfigCommand>([
          [
            'broken',
            () => {
              throw new Error('The tool is missing.');
            },
          ],
          ['other', other],
        ]),
      ),
    ).toBe(1);
    expect(other).toHaveBeenCalled();
    expect(error).toHaveBeenCalledWith('❌ broken: The tool is missing.');
    expect(error).toHaveBeenCalledWith(
      '❌ 1 of 2 configuration checks failed: broken.',
    );
  });

  it('prints the help and runs nothing with --help', async () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});
    const check = vi.fn((): number => 0);

    expect(
      await runValidateConfigs(['--help'], new Map([['one', check]])),
    ).toBe(0);
    expect(check).not.toHaveBeenCalled();
    expect(log).toHaveBeenCalledWith(
      expect.stringContaining('Usage: rites validate configs'),
    );
  });

  it('refuses an unknown flag', async () => {
    await expect(runValidateConfigs(['--nope'])).rejects.toThrow('--nope');
  });
});

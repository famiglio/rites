/**
 * @file Tests of the arguments of the `rites settings` command: the help, a
 * missing or unknown target, an option of the other target, and an unknown
 * option. The settings themselves are tested in `repository-settings.test.ts`
 * and `write-ruleset.test.ts`.
 */

import { afterEach, describe, expect, it, vi } from 'vitest';

import { main } from '../src/cli.js';
import { runSettings } from '../src/commands/settings.js';

afterEach(() => {
  vi.restoreAllMocks();
});

describe('runSettings', () => {
  it('prints its help with --help', async () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});

    expect(await runSettings(['repo', '--help'])).toBe(0);
    expect(log.mock.calls[0]?.[0]).toContain('Usage: rites settings repo');
  });

  it('exits with 1 without a target', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});

    expect(await runSettings([])).toBe(1);
    expect(error.mock.calls[0]?.[0]).toContain('name what to set');
  });

  it('exits with 1 for an unknown target', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});

    expect(await runSettings(['org'])).toBe(1);
    expect(error.mock.calls[0]?.[0]).toContain('unknown target "org"');
  });

  it('lists the ruleset target in its help', async () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});

    expect(await runSettings(['--help'])).toBe(0);
    expect(log.mock.calls[0]?.[0]).toContain(
      'rites settings ruleset [--write]',
    );
  });

  it('exits with 1 for --apply with ruleset', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});

    expect(await runSettings(['ruleset', '--apply'])).toBe(1);
    expect(error.mock.calls[0]?.[0]).toContain('--apply is an option of repo');
  });

  it('exits with 1 for --write with repo', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});

    expect(await runSettings(['repo', '--write'])).toBe(1);
    expect(error.mock.calls[0]?.[0]).toContain(
      '--write is an option of ruleset',
    );
  });

  it('rejects an unknown option', async () => {
    await expect(runSettings(['repo', '--dry-run'])).rejects.toThrow(
      /Unknown option/u,
    );
  });

  it('is a command of rites', async () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});

    expect(await main(['settings', '--help'])).toBe(0);
    expect(log.mock.calls[0]?.[0]).toContain('Usage: rites settings repo');
  });
});

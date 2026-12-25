/**
 * @file Tests of the `rites` command: the help, the version and an unknown
 * command, with the exit code and the output of each.
 */

import { readFileSync } from 'node:fs';

import { afterEach, describe, expect, it, vi } from 'vitest';

import { main } from '../src/main.js';

const { version } = JSON.parse(
  readFileSync(new URL('../package.json', import.meta.url), 'utf8'),
) as { version: string };

describe('main', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('prints the version with --version and exits with 0', async () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});

    expect(await main(['--version'])).toBe(0);
    expect(log).toHaveBeenCalledWith(version);
  });

  it('prints the help without arguments and exits with 0', async () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});

    expect(await main([])).toBe(0);
    expect(log.mock.calls[0]?.[0]).toContain('Usage: rites');
  });

  it('prints the help with -h even with a command', async () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});

    expect(await main(['anything', '-h'])).toBe(0);
    expect(log.mock.calls[0]?.[0]).toContain('Usage: rites');
  });

  it('reports an unknown command and exits with 1', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});

    expect(await main(['nope'])).toBe(1);
    expect(error).toHaveBeenCalledWith(
      '❌ rites: unknown command "nope". Run "rites --help".',
    );
  });

  it('rejects an unknown option', async () => {
    await expect(main(['--nope'])).rejects.toThrow(/Unknown option/u);
  });

  it('runs the sync command with the arguments after its name', async () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});

    expect(await main(['sync', '--help'])).toBe(0);
    expect(log.mock.calls[0]?.[0]).toContain('Usage: rites sync');
  });

  it('reports the old fcp and copyf commands as unknown', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});

    expect(await main(['fcp'])).toBe(1);
    expect(await main(['copyf'])).toBe(1);
    expect(error).toHaveBeenCalledWith(
      '❌ rites: unknown command "fcp". Run "rites --help".',
    );
  });

  it('runs the release command with the arguments after its name', async () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});

    expect(await main(['release', '--help'])).toBe(0);
    expect(log.mock.calls.at(-1)?.[0]).toContain('Usage: rites release');
  });

  it('lists sync in the help', async () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});

    expect(await main(['--help'])).toBe(0);
    expect(log.mock.calls.at(-1)?.[0]).toContain(
      'sync                Sync files or folders into target folders, as a rite',
    );
    expect(log.mock.calls.at(-1)?.[0]).toContain(
      'validate            Check the configuration files, skills and standards of the project',
    );
  });

  it('runs the validate command and its subcommands', async () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});

    expect(await main(['validate', '--help'])).toBe(0);
    expect(log).toHaveBeenLastCalledWith(
      expect.stringContaining('Usage: rites validate <command>'),
    );

    expect(await main(['validate', 'config', '--help'])).toBe(0);
    expect(log).toHaveBeenLastCalledWith(
      expect.stringContaining('Usage: rites validate config <command>'),
    );

    expect(await main(['validate', 'config', 'lefthook', '--help'])).toBe(0);
    expect(log).toHaveBeenLastCalledWith(
      expect.stringContaining('Usage: rites validate config lefthook'),
    );

    expect(await main(['validate', 'configs', '--help'])).toBe(0);
    expect(log).toHaveBeenLastCalledWith(
      expect.stringContaining('Usage: rites validate configs'),
    );

    expect(await main(['validate', 'skills', '--help'])).toBe(0);
    expect(log).toHaveBeenLastCalledWith(
      expect.stringContaining('Usage: rites validate skills'),
    );

    expect(await main(['validate', 'standards', '--help'])).toBe(0);
    expect(log).toHaveBeenLastCalledWith(
      expect.stringContaining('Usage: rites validate standards'),
    );
  });

  it('reports an unknown validate subcommand', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});

    expect(await main(['validate', 'nope'])).toBe(1);
    expect(error).toHaveBeenCalledWith(
      '❌ rites validate: unknown command "nope". Run "rites validate --help".',
    );

    expect(await main(['validate', 'config', 'nope'])).toBe(1);
    expect(error).toHaveBeenCalledWith(
      '❌ rites validate config: unknown command "nope". Run "rites validate config --help".',
    );
  });

  it('runs the sync version command and its subcommands', async () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});

    expect(await main(['sync', 'version', '--help'])).toBe(0);
    expect(log).toHaveBeenLastCalledWith(
      expect.stringContaining('Usage: rites sync version <node|plugin|pnpm>'),
    );

    expect(await main(['sync', 'version', 'node', '--help'])).toBe(0);
    expect(log).toHaveBeenLastCalledWith(
      expect.stringContaining('Usage: rites sync version node'),
    );

    expect(await main(['sync', 'version', 'plugin', '--help'])).toBe(0);
    expect(log).toHaveBeenLastCalledWith(
      expect.stringContaining('Usage: rites sync version plugin'),
    );

    expect(await main(['sync', 'version', 'pnpm', '--help'])).toBe(0);
    expect(log).toHaveBeenLastCalledWith(
      expect.stringContaining('Usage: rites sync version pnpm'),
    );
  });

  it('prints no sentence with --json, in a terminal too', async () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const isTTY = Object.getOwnPropertyDescriptor(process.stderr, 'isTTY');
    Object.defineProperty(process.stderr, 'isTTY', {
      configurable: true,
      value: true,
    });

    try {
      await main(['sync', 'version', 'node', '--json', '--help']);
    } finally {
      if (isTTY === undefined) {
        Reflect.deleteProperty(process.stderr, 'isTTY');
      } else {
        Object.defineProperty(process.stderr, 'isTTY', isTTY);
      }
    }

    expect(error).not.toHaveBeenCalled();
    expect(log).toHaveBeenCalledOnce();
    expect(log.mock.calls[0]?.[0]).toContain('Usage: rites sync version node');
  });

  it('reports an unknown sync version subcommand', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});

    expect(await main(['sync', 'version', 'nope'])).toBe(1);
    expect(error).toHaveBeenCalledWith(
      '❌ rites sync version: unknown command "nope". Run "rites sync version --help".',
    );
  });
});

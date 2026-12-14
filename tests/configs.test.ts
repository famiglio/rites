/**
 * @file Tests of the `rites configs` command: the help, the usage errors, a
 * missing validator, and the exit code and arguments of the validators, with
 * a fake `coderabbit` and `pnpm` on the `PATH`.
 */

import { chmod, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import process from 'node:process';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { main } from '../src/cli.js';
import { runConfigs } from '../src/commands/configs.js';

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe('runConfigs', () => {
  it('prints its help with --help', async () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});

    expect(await runConfigs(['--help'])).toBe(0);
    expect(log.mock.calls[0]?.[0]).toContain(
      'Usage: rites configs <coderabbit | renovate> --validate',
    );
  });

  it.each([
    [[], 'name the configuration'],
    [['eslint', '--validate'], 'unknown configuration "eslint"'],
    [['coderabbit'], 'name what to do, such as --validate'],
  ])('exits with 1 for %j', async (args, message) => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});

    expect(await runConfigs(args)).toBe(1);
    expect(error.mock.calls[0]?.[0]).toContain(message);
  });

  it('rejects an unknown option', async () => {
    await expect(runConfigs(['coderabbit', '--fix'])).rejects.toThrow(
      /Unknown option/u,
    );
  });

  it('names the CodeRabbit CLI when it is not installed', async () => {
    vi.stubEnv('PATH', '');

    await expect(runConfigs(['coderabbit', '--validate'])).rejects.toThrow(
      'configs coderabbit needs coderabbit, which is not installed. Install it first:\n  coderabbit: Install the CodeRabbit CLI from https://docs.coderabbit.ai/cli.',
    );
  });

  it('names pnpm when it is not installed', async () => {
    vi.stubEnv('PATH', '');

    await expect(runConfigs(['renovate', '--validate'])).rejects.toThrow(
      'configs renovate needs pnpm, which is not installed.',
    );
  });

  it('is a command of rites', async () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});

    expect(await main(['configs', '--help'])).toBe(0);
    expect(log.mock.calls[0]?.[0]).toContain('Usage: rites configs');
  });
});

describe.skipIf(process.platform === 'win32')(
  'runConfigs with fake validators',
  () => {
    let folder = '';

    beforeEach(async () => {
      folder = await mkdtemp(path.join(tmpdir(), 'rites-configs-'));
      // Each records its arguments and folder, and exits with FAKE_EXIT.
      for (const program of ['coderabbit', 'pnpm']) {
        await writeFile(
          path.join(folder, program),
          '#!/bin/sh\nif [ "$1" = "--version" ]; then exit 0; fi\nprintf "%s|%s" "$*" "$PWD" > "$FAKE_LOG"\nexit "${FAKE_EXIT:-0}"\n',
        );
        await chmod(path.join(folder, program), 0o755);
      }
      vi.stubEnv('PATH', folder);
      vi.stubEnv('FAKE_LOG', path.join(folder, 'calls.log'));
      vi.spyOn(process, 'cwd').mockReturnValue(folder);
    });

    afterEach(async () => {
      await rm(folder, { recursive: true, force: true });
    });

    it('runs config validate in the current folder, and exits with 0', async () => {
      expect(await runConfigs(['coderabbit', '--validate'])).toBe(0);
      expect(await readFile(path.join(folder, 'calls.log'), 'utf8')).toBe(
        `config validate|${folder}`,
      );
    });

    it('runs renovate-config-validator --strict through pnpm dlx', async () => {
      expect(await runConfigs(['renovate', '--validate'])).toBe(0);
      expect(await readFile(path.join(folder, 'calls.log'), 'utf8')).toBe(
        `dlx --allow-build=core-js-pure,dtrace-provider,protobufjs,re2 --package renovate renovate-config-validator --strict|${folder}`,
      );
    });

    it('exits with the exit code of the validator', async () => {
      vi.stubEnv('FAKE_EXIT', '1');

      expect(await runConfigs(['coderabbit', '--validate'])).toBe(1);
      expect(await runConfigs(['renovate', '--validate'])).toBe(1);
    });
  },
);

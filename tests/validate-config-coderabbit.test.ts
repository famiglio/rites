/**
 * @file Tests the `rites validate config coderabbit` command, with injected
 * runners and a fake coderabbit command in a temporary folder.
 */

import { spawnSync, type SpawnSyncReturns } from 'node:child_process';
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { CODERABBIT_FILE } from '../src/commands/validate/config/coderabbit/coderabbit-names.js';
import { prepareCoderabbitCall } from '../src/commands/validate/config/coderabbit/prepare-coderabbit-call.js';
import { resolveConfigArgs } from '../src/commands/validate/config/coderabbit/resolve-config-args.js';
import { run } from '../src/commands/validate/config/coderabbit/run.js';

const originalCwd = process.cwd();
const cli = path.join(import.meta.dirname, '..', 'src', 'index.ts');
const tsxLoader = import.meta.resolve('tsx');
const configContent = 'version: 3\nlanguage: en-US\n';

describe('validate-config-coderabbit', () => {
  let tempDir: string;
  let root: string;
  let binDir: string;
  let outsideDir: string;

  beforeEach(() => {
    const created = mkdtempSync(
      path.join(tmpdir(), 'validate-config-coderabbit-'),
    );
    tempDir = realpathSync(created);
    root = path.join(tempDir, 'project');
    binDir = path.join(tempDir, 'bin');
    outsideDir = path.join(tempDir, 'outside');
    mkdirSync(root);
    mkdirSync(binDir);
    mkdirSync(outsideDir);
    process.chdir(root);
  });

  afterEach(() => {
    process.chdir(originalCwd);
    rmSync(tempDir, { force: true, recursive: true });
  });

  /**
   * Installs a fake `coderabbit` executable in `binDir` that prints its
   * arguments and exits with the given code.
   *
   * @param exitCode - The exit code the fake command returns.
   */
  const installFakeCoderabbit = (exitCode: number): void => {
    const posixBin = path.join(binDir, 'coderabbit');
    writeFileSync(
      posixBin,
      `#!/bin/sh\nprintf 'ran coderabbit'\nfor arg in "$@"; do printf ' [%s]' "$arg"; done\nprintf '\\n'\nexit ${exitCode}\n`,
      { mode: 0o755 },
    );
    const winBin = path.join(binDir, 'coderabbit.cmd');
    writeFileSync(
      winBin,
      `@echo off\r\nsetlocal enabledelayedexpansion\r\nset "out=ran coderabbit"\r\nfor %%A in (%*) do set "out=!out! [%%~A]"\r\necho !out!\r\nexit /b ${exitCode}\r\n`,
    );
  };

  /**
   * Runs the command from the command line in `root`.
   *
   * @param args - The command-line arguments.
   * @param envPath - The `PATH` environment variable.
   * @returns The spawn result.
   */
  const runCli = (
    args: readonly string[],
    envPath: string,
  ): SpawnSyncReturns<string> =>
    spawnSync(
      process.execPath,
      ['--import', tsxLoader, cli, 'validate', 'config', 'coderabbit', ...args],
      {
        cwd: root,
        encoding: 'utf8',
        env: { ...process.env, PATH: envPath },
      },
    );

  describe('resolveConfigArgs', () => {
    it('passes the path of .coderabbit.yaml by default', () => {
      writeFileSync(path.join(root, CODERABBIT_FILE), configContent);

      expect(resolveConfigArgs([])).toEqual([
        'config',
        'validate',
        CODERABBIT_FILE,
      ]);
    });

    it('passes a custom configuration file path', () => {
      writeFileSync(path.join(root, '.coderabbit.yml'), configContent);

      expect(resolveConfigArgs(['.coderabbit.yml'])).toEqual([
        'config',
        'validate',
        '.coderabbit.yml',
      ]);
    });

    it('passes a nested custom configuration file path', () => {
      mkdirSync(path.join(root, 'config'));
      writeFileSync(path.join(root, 'config/coderabbit.yml'), configContent);

      expect(resolveConfigArgs(['config/coderabbit.yml'])).toEqual([
        'config',
        'validate',
        'config/coderabbit.yml',
      ]);
    });

    it('normalizes an absolute configuration file path inside the current folder', () => {
      mkdirSync(path.join(root, 'config'));
      const nested = path.join(root, 'config', 'coderabbit.yml');
      writeFileSync(nested, configContent);

      expect(resolveConfigArgs([nested])).toEqual([
        'config',
        'validate',
        'config/coderabbit.yml',
      ]);
    });

    // Backslashes are literal filename characters only on POSIX systems.
    it.skipIf(process.platform === 'win32')(
      'preserves literal backslashes in POSIX filenames',
      () => {
        const backslashFile = String.raw`config\coderabbit.yaml`;
        writeFileSync(path.join(root, backslashFile), configContent);

        expect(resolveConfigArgs([backslashFile], 'linux')).toEqual([
          'config',
          'validate',
          backslashFile,
        ]);
      },
    );

    // Backslashes are path separators on Windows and must normalize to `/`.
    it.skipIf(process.platform === 'win32')(
      'normalizes backslashes to forward slashes when targeting win32',
      () => {
        const backslashFile = String.raw`config\coderabbit.yaml`;
        writeFileSync(path.join(root, backslashFile), configContent);

        expect(resolveConfigArgs([backslashFile], 'win32')).toEqual([
          'config',
          'validate',
          'config/coderabbit.yaml',
        ]);
      },
    );

    it('refuses when .coderabbit.yaml is missing', () => {
      expect(() => resolveConfigArgs([])).toThrow(
        '".coderabbit.yaml" is not a file that exists.',
      );
    });

    it('refuses when a custom configuration file is missing', () => {
      expect(() => resolveConfigArgs(['missing.yaml'])).toThrow(
        '"missing.yaml" is not a file that exists.',
      );
    });

    it('refuses an empty file path', () => {
      expect(() => resolveConfigArgs([''])).toThrow(
        '"" is not a file that exists.',
      );
    });

    it('refuses a directory path', () => {
      mkdirSync(path.join(root, 'config-dir'));

      expect(() => resolveConfigArgs(['config-dir'])).toThrow(
        '"config-dir" is not a file that exists.',
      );
    });

    it('refuses a path outside the current folder', () => {
      writeFileSync(path.join(outsideDir, 'coderabbit.yaml'), configContent);

      expect(() => resolveConfigArgs(['../outside/coderabbit.yaml'])).toThrow(
        'must stay inside the current folder',
      );
    });

    it('refuses a symlink pointing outside the current folder', () => {
      const outsideFile = path.join(outsideDir, 'coderabbit.yaml');
      writeFileSync(outsideFile, configContent);
      symlinkSync(outsideFile, path.join(root, 'escape.yaml'));

      expect(() => resolveConfigArgs(['escape.yaml'])).toThrow(
        'must stay inside the current folder',
      );
    });

    it('refuses more than one configuration file', () => {
      expect(() => resolveConfigArgs(['a.yaml', 'b.yaml'])).toThrow(
        'Pass at most one configuration file to validate.',
      );
    });
  });

  describe('prepareCoderabbitCall', () => {
    it('passes spaces, Unicode, and literal backslashes directly on POSIX without a shell', () => {
      const args = [
        'config',
        'validate',
        String.raw`custom config/règles\v3.yaml`,
      ];

      expect(prepareCoderabbitCall(args, 'linux')).toEqual({
        args,
        file: 'coderabbit',
        shell: false,
      });
    });

    it('uses commandCall shell execution on Windows for safe arguments', () => {
      expect(
        prepareCoderabbitCall(
          ['config', 'validate', 'config/coderabbit.yml'],
          'win32',
        ),
      ).toEqual({
        args: [],
        file: 'coderabbit config validate config/coderabbit.yml',
        shell: true,
      });
    });

    it('rejects shell-unsafe characters on Windows', () => {
      expect(() =>
        prepareCoderabbitCall(
          ['config', 'validate', 'custom config.yaml'],
          'win32',
        ),
      ).toThrow('is not safe in a shell');
    });
  });

  describe('run', () => {
    it('passes default arguments, returns 0, and leaves .coderabbit.yaml unchanged', () => {
      const configPath = path.join(root, CODERABBIT_FILE);
      writeFileSync(configPath, configContent);
      const runValidator = vi.fn().mockReturnValue(0);

      expect(run({ args: [], runValidator })).toBe(0);
      expect(runValidator).toHaveBeenCalledWith([
        'config',
        'validate',
        CODERABBIT_FILE,
      ]);
      expect(readFileSync(configPath, 'utf8')).toBe(configContent);
    });

    it('passes a custom file path to the validator', () => {
      writeFileSync(path.join(root, 'custom.yaml'), configContent);
      const runValidator = vi.fn().mockReturnValue(0);

      expect(run({ args: ['custom.yaml'], runValidator })).toBe(0);
      expect(runValidator).toHaveBeenCalledWith([
        'config',
        'validate',
        'custom.yaml',
      ]);
    });

    it('forwards a non-zero exit code and changes nothing', () => {
      const configPath = path.join(root, CODERABBIT_FILE);
      writeFileSync(configPath, configContent);
      const runValidator = vi.fn().mockReturnValue(1);

      expect(run({ args: [], runValidator })).toBe(1);
      expect(readFileSync(configPath, 'utf8')).toBe(configContent);
    });

    it('refuses an unknown flag such as --fix', () => {
      writeFileSync(path.join(root, CODERABBIT_FILE), configContent);
      const runValidator = vi.fn().mockReturnValue(0);

      expect(() => run({ args: ['--fix'], runValidator })).toThrow('--fix');
      expect(runValidator).not.toHaveBeenCalled();
    });
  });

  describe('command line', () => {
    it('prints the help without needing coderabbit', () => {
      const { status, stdout } = runCli(['--help'], root);

      expect(status).toBe(0);
      expect(stdout).toContain('Usage: rites validate config coderabbit');
    });

    it('asks to install coderabbit when it is missing from PATH', () => {
      writeFileSync(path.join(root, CODERABBIT_FILE), configContent);
      const { status, stderr } = runCli([], root);

      expect(status).toBe(1);
      expect(stderr).toMatch(
        /^rites: The command "coderabbit" is not installed/u,
      );
      expect(stderr).toContain('https://docs.coderabbit.ai/cli');
    });

    it('exits with 0 when coderabbit passes and leaves .coderabbit.yaml unchanged', () => {
      const configPath = path.join(root, CODERABBIT_FILE);
      writeFileSync(configPath, configContent);
      installFakeCoderabbit(0);

      const { status, stdout } = runCli(
        [],
        `${binDir}${path.delimiter}${process.env['PATH'] ?? ''}`,
      );

      expect(status).toBe(0);
      expect(stdout.trim()).toBe(
        'ran coderabbit [config] [validate] [.coderabbit.yaml]',
      );
      expect(readFileSync(configPath, 'utf8')).toBe(configContent);
    });

    it('passes a custom configuration file on the command line', () => {
      mkdirSync(path.join(root, 'config'));
      const configPath = path.join(root, 'config', 'coderabbit.yml');
      writeFileSync(configPath, configContent);
      installFakeCoderabbit(0);

      const { status, stdout } = runCli(
        ['config/coderabbit.yml'],
        `${binDir}${path.delimiter}${process.env['PATH'] ?? ''}`,
      );

      expect(status).toBe(0);
      expect(stdout.trim()).toBe(
        'ran coderabbit [config] [validate] [config/coderabbit.yml]',
      );
      expect(readFileSync(configPath, 'utf8')).toBe(configContent);
    });

    // Windows uses shell execution via commandCall, which rejects spaces.
    it.skipIf(process.platform === 'win32')(
      'passes a POSIX configuration file path containing a space as one argument',
      () => {
        const configPath = path.join(root, 'custom config.yaml');
        writeFileSync(configPath, configContent);
        installFakeCoderabbit(0);

        const { status, stdout } = runCli(
          ['custom config.yaml'],
          `${binDir}${path.delimiter}${process.env['PATH'] ?? ''}`,
        );

        expect(status).toBe(0);
        expect(stdout.trim()).toBe(
          'ran coderabbit [config] [validate] [custom config.yaml]',
        );
        expect(readFileSync(configPath, 'utf8')).toBe(configContent);
      },
    );

    it('exits with 1 when coderabbit fails and leaves .coderabbit.yaml unchanged', () => {
      const configPath = path.join(root, CODERABBIT_FILE);
      writeFileSync(configPath, configContent);
      installFakeCoderabbit(1);

      const { status, stderr } = runCli(
        [],
        `${binDir}${path.delimiter}${process.env['PATH'] ?? ''}`,
      );

      expect(status).toBe(1);
      expect(stderr).toContain(
        'The CodeRabbit configuration is not valid. Fix the errors above, then run this command again.',
      );
      expect(readFileSync(configPath, 'utf8')).toBe(configContent);
    });

    it('prints only the single-line error message when .coderabbit.yaml is missing', () => {
      installFakeCoderabbit(0);

      const { status, stderr } = runCli(
        [],
        `${binDir}${path.delimiter}${process.env['PATH'] ?? ''}`,
      );

      expect(status).toBe(1);
      expect(stderr).toBe(
        'rites: ".coderabbit.yaml" is not a file that exists.\n',
      );
    });
  });
});

/**
 * @file Tests the `rites sync version pnpm` command, with fixed tags, fake
 * pnpm commands, and a read-only check against the local pnpm binary in a
 * temporary folder.
 */

import { spawnSync, type SpawnSyncReturns } from 'node:child_process';
import {
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { DistTags } from '../src/commands/sync/version/pnpm/dist-tags.js';
import { parseDistTags } from '../src/commands/sync/version/pnpm/parse-dist-tags.js';
import { parseUserAgent } from '../src/commands/sync/version/pnpm/parse-user-agent.js';
import { planPnpmVersion } from '../src/commands/sync/version/pnpm/plan-pnpm-version.js';
import { readPnpmVersion } from '../src/commands/sync/version/pnpm/read-pnpm-version.js';
import { readRunningVersion } from '../src/commands/sync/version/pnpm/read-running-version.js';
import { run } from '../src/commands/sync/version/pnpm/run.js';

const cli = path.join(import.meta.dirname, '..', 'src', 'index.ts');
const command = path.join(
  import.meta.dirname,
  '..',
  'src',
  'commands/sync/version/pnpm/read-running-version.ts',
);
const commandUrl = pathToFileURL(command).href;
const tsxLoader = import.meta.resolve('tsx');
const LOCKFILE_WITHOUT_PM_DEPS =
  "lockfileVersion: '9.0'\n\nimporters:\n  .:\n    configDependencies: {}\n";

const tags: DistTags = {
  latest: '12.29.0',
  'latest-11': '11.29.1',
  'latest-12': '12.29.0',
  'next-13': '13.0.0-alpha.0',
};

const sameMajor = { allowMajor: false };
const anyMajor = { allowMajor: true };

/**
 * Writes `package.json` in the current folder with a package manager.
 *
 * @param packageManager - The value of the field.
 */
function writeManifest(packageManager?: string): void {
  writeFileSync('package.json', JSON.stringify({ name: 'x', packageManager }));
}

/**
 * Runs the command without pnpm.
 *
 * @param args - The arguments of the command line.
 * @param update - What to do instead of `pnpm self-update`.
 * @returns The exit code.
 */
function runScript(
  args: readonly string[],
  update = (version: string): void => {
    writeManifest(`pnpm@${version}`);
  },
): number {
  return run({
    args,
    loadRunning: () => readPnpmVersion() ?? '12.29.0',
    loadTags: () => tags,
    update,
  });
}

describe('planPnpmVersion', () => {
  it('finds the latest release of the same major', () => {
    expect(planPnpmVersion('12.9.0', tags, sameMajor)).toEqual({
      expected: '12.29.0',
      newerMajor: undefined,
    });
  });

  it('picks the latest release when packageManager is missing', () => {
    expect(planPnpmVersion(undefined, tags, sameMajor)).toEqual({
      expected: '12.29.0',
      newerMajor: undefined,
    });
  });

  it('reports a newer major, and stays in the current one', () => {
    expect(planPnpmVersion('11.0.0', tags, sameMajor)).toEqual({
      expected: '11.29.1',
      newerMajor: 12,
    });
  });

  it('moves to the newest major with allowMajor', () => {
    expect(planPnpmVersion('11.0.0', tags, anyMajor)).toEqual({
      expected: '12.29.0',
      newerMajor: undefined,
    });
  });

  it.each([sameMajor, anyMajor])(
    'never moves back to an older version with %o',
    (options) => {
      expect(planPnpmVersion('12.30.0', tags, options).expected).toBe(
        '12.30.0',
      );
    },
  );

  it.each(['latest', '^12.0.0', '12', '13.0.0-alpha.0'])(
    'refuses "%s", which is not an exact release',
    (version) => {
      expect(() => planPnpmVersion(version, tags, sameMajor)).toThrow(
        'exact version',
      );
    },
  );

  it('refuses a major without a tag', () => {
    expect(() => planPnpmVersion('99.0.0', tags, sameMajor)).toThrow(
      'no "latest-99" release',
    );
  });

  it('refuses tags without latest', () => {
    expect(() => planPnpmVersion('12.0.0', {}, sameMajor)).toThrow(
      'no "latest" release',
    );
  });
});

describe('parseDistTags', () => {
  it('reads the tags', () => {
    expect(parseDistTags(JSON.stringify(tags))).toEqual(tags);
  });

  it.each(['', 'not JSON'])('refuses "%s", which is not JSON', (output) => {
    expect(() => parseDistTags(output)).toThrow('valid JSON');
  });

  it.each(['null', '[]', '"12.29.0"', '{"latest":12}'])(
    'refuses %s, which does not hold tags',
    (output) => {
      expect(() => parseDistTags(output)).toThrow('the tags of pnpm');
    },
  );
});

describe('the files of a project', () => {
  const originalCwd = process.cwd();
  let root: string;

  beforeEach(() => {
    root = mkdtempSync(path.join(tmpdir(), 'sync-pnpm-version-'));
    process.chdir(root);
    writeManifest('pnpm@11.0.0');
  });

  afterEach(() => {
    process.chdir(originalCwd);
    rmSync(root, { recursive: true });
  });

  it('reads the version, without its hash', () => {
    writeManifest('pnpm@12.28.0+sha512.abc');

    expect(readPnpmVersion()).toBe('12.28.0');
  });

  it('returns undefined when packageManager is missing', () => {
    writeManifest();

    expect(readPnpmVersion()).toBeUndefined();
  });

  it('fails when package.json is missing', () => {
    rmSync('package.json');

    expect(() => readPnpmVersion()).toThrow(
      'package.json does not exist in the current folder.',
    );
  });

  it.each(['', 'npm@12.0.0', 'pnpm'])(
    'refuses %s as the package manager',
    (packageManager) => {
      writeManifest(packageManager);

      expect(() => readPnpmVersion()).toThrow('must be pnpm');
    },
  );

  describe('run', () => {
    const log = vi.spyOn(console, 'log');
    const error = vi.spyOn(console, 'error');
    const warn = vi.spyOn(console, 'warn');

    beforeEach(() => {
      for (const spy of [log, error, warn]) {
        spy.mockReset().mockReturnValue();
      }
    });

    it('changes nothing without --fix, and says how to fix', () => {
      const manifest = readFileSync('package.json', 'utf8');

      expect(runScript([])).toBe(1);
      expect(readFileSync('package.json', 'utf8')).toBe(manifest);
      expect(error.mock.calls).toEqual([
        ['❌ Outdated:\n  packageManager: pnpm@11.0.0 -> pnpm@11.29.1'],
        ['💡 Run this command again with --fix to update.'],
      ]);
    });

    it('updates within the same major with --fix', () => {
      expect(runScript(['--fix'])).toBe(0);
      expect(readPnpmVersion()).toBe('11.29.1');
      expect(warn).toHaveBeenCalledWith(
        expect.stringContaining('pnpm 12 is available.'),
      );
    });

    it('reports missing packageManager without --fix, and adds it with --fix in a subfolder', () => {
      const pkgDir = path.join(root, 'packages', 'pkg-a');
      mkdirSync(pkgDir, { recursive: true });
      process.chdir(pkgDir);
      writeManifest();

      expect(runScript([])).toBe(1);
      expect(readPnpmVersion()).toBeUndefined();
      expect(error.mock.calls).toEqual([
        ['❌ Outdated:\n  packageManager: missing -> pnpm@12.29.0'],
        ['💡 Run this command again with --fix to update.'],
      ]);

      expect(runScript(['--fix'])).toBe(0);
      expect(readPnpmVersion()).toBe('12.29.0');
    });

    it('moves to a newer major only with --allow-major', () => {
      expect(runScript(['--fix', '--allow-major'])).toBe(0);
      expect(readPnpmVersion()).toBe('12.29.0');
      expect(warn).not.toHaveBeenCalled();
    });

    it('passes when the version is up to date', () => {
      writeManifest('pnpm@12.29.0');

      expect(runScript([])).toBe(0);
      expect(log).toHaveBeenCalledWith('✅ pnpm 12.29.0 is up to date.');
    });

    it('fails when the update leaves the old version', () => {
      expect(() => runScript(['--fix'], () => {})).toThrow(
        'left pnpm@11.0.0 in packageManager',
      );
    });

    it('prints the running version, and warns when it is another one', () => {
      writeManifest('pnpm@12.29.0');
      const exitCode = run({
        args: [],
        loadRunning: () => '12.26.0',
        loadTags: () => tags,
        update: (version) => {
          writeManifest(`pnpm@${version}`);
        },
      });

      expect(exitCode).toBe(0);
      expect(log).toHaveBeenCalledWith('📦 pnpm 12.26.0 runs in this project.');
      expect(warn).toHaveBeenCalledWith(
        expect.stringContaining('packageManager has pnpm@12.29.0 instead.'),
      );
    });

    it.each([
      ['pnpm@12.29.0', '12.29.0', '12.29.0', null, 'ok', 0],
      ['pnpm@11.0.0', '11.0.0', '11.29.1', 12, 'outdated', 1],
      [undefined, null, '12.29.0', null, 'outdated', 1],
    ])(
      'prints only JSON with --json for %s',
      (packageManager, current, latest, newerMajor, status, exitCode) => {
        writeManifest(packageManager);

        expect(runScript(['--json'])).toBe(exitCode);
        expect(log).toHaveBeenCalledOnce();
        expect(JSON.parse(String(log.mock.calls[0]?.[0]))).toEqual({
          tool: 'pnpm',
          current: { packageManager: current },
          latest,
          newerMajor,
          status,
          fixed: false,
        });
        expect(error).not.toHaveBeenCalled();
        expect(warn).not.toHaveBeenCalled();
      },
    );

    it('updates with --fix --json, and says what it found', () => {
      expect(runScript(['--fix', '--json'])).toBe(0);
      expect(readPnpmVersion()).toBe('11.29.1');
      expect(JSON.parse(String(log.mock.calls[0]?.[0]))).toMatchObject({
        current: { packageManager: '11.0.0' },
        status: 'outdated',
        fixed: true,
      });
    });

    it('prints no JSON when the update leaves the old version', () => {
      expect(() => runScript(['--fix', '--json'], () => {})).toThrow(
        'left pnpm@11.0.0 in packageManager',
      );
      expect(log).not.toHaveBeenCalled();
    });

    it('prints the help without reading the project', () => {
      rmSync('package.json');

      expect(runScript(['--help'])).toBe(0);
      expect(log).toHaveBeenCalledWith(
        expect.stringContaining('Usage: rites sync version pnpm'),
      );
    });

    it('refuses an unknown flag', () => {
      expect(() => runScript(['--lts'])).toThrow('--lts');
    });
  });
});

describe('parseUserAgent', () => {
  it('reads the pnpm version from npm_config_user_agent', () => {
    expect(parseUserAgent('pnpm/12.29.0 npm/? node/? linux x64')).toBe(
      '12.29.0',
    );
    expect(parseUserAgent('pnpm/13.0.0-alpha.0 npm/?')).toBe('13.0.0-alpha.0');
  });

  it.each([undefined, '', 'npm/11.0.0 node/v26.0.0', 'pnpm/latest'])(
    'returns undefined for %s',
    (userAgent) => {
      expect(parseUserAgent(userAgent)).toBeUndefined();
    },
  );
});

describe('readRunningVersion', () => {
  it('reads the version from npm_config_user_agent without spawning pnpm', () => {
    expect(
      readRunningVersion({ npm_config_user_agent: 'pnpm/12.28.0 npm/?' }),
    ).toBe('12.28.0');
  });

  it('runs pnpm --version outside a temporary project without editing its lockfile', () => {
    const repoPnpm = readPnpmVersion();
    const root = mkdtempSync(path.join(tmpdir(), 'sync-pnpm-version-ro-'));
    try {
      const manifest = JSON.stringify({
        name: 'x',
        packageManager: `pnpm@${repoPnpm}`,
      });
      writeFileSync(path.join(root, 'package.json'), manifest);
      writeFileSync(
        path.join(root, 'pnpm-lock.yaml'),
        LOCKFILE_WITHOUT_PM_DEPS,
      );

      const env = { ...process.env };
      delete env['npm_config_user_agent'];
      const { status, stderr, stdout } = spawnSync(
        process.execPath,
        [
          '--import',
          tsxLoader,
          '--input-type=module',
          '-e',
          `import { readRunningVersion } from ${JSON.stringify(commandUrl)}; console.log(readRunningVersion());`,
        ],
        { cwd: root, encoding: 'utf8', env },
      );

      expect(stderr).toBe('');
      expect(status).toBe(0);
      expect(stdout.trim()).toMatch(/^\d+\.\d+\.\d+/);
      expect(readFileSync(path.join(root, 'package.json'), 'utf8')).toBe(
        manifest,
      );
      expect(readFileSync(path.join(root, 'pnpm-lock.yaml'), 'utf8')).toBe(
        LOCKFILE_WITHOUT_PM_DEPS,
      );
      expect(
        readdirSync(root).toSorted((a, b) => a.localeCompare(b, 'en')),
      ).toEqual(['package.json', 'pnpm-lock.yaml']);
    } finally {
      rmSync(root, { force: true, recursive: true });
    }
  });
});

// The fake command is a shell script, which Windows cannot run.
describe.skipIf(process.platform === 'win32')('the CLI command', () => {
  let root: string;
  let bin: string;
  let project: string;
  let manifest: string;

  beforeEach(() => {
    const folder = mkdtempSync(path.join(tmpdir(), 'sync-pnpm-cli-'));
    root = realpathSync(folder);
    bin = path.join(root, 'bin');
    project = path.join(root, 'project');
    mkdirSync(bin);
    mkdirSync(project);
    manifest = JSON.stringify({ name: 'x', packageManager: 'pnpm@12.29.0' });
    writeFileSync(path.join(project, 'package.json'), manifest);
    writeFileSync(
      path.join(project, 'pnpm-lock.yaml'),
      LOCKFILE_WITHOUT_PM_DEPS,
    );
    writeFileSync(
      path.join(bin, 'pnpm'),
      [
        '#!/bin/sh',
        'if [ "$npm_config_manage_package_manager_versions" != "false" ] || [ "$pnpm_config_manage_package_manager_versions" != "false" ]; then',
        '  echo "manage_package_manager_versions must be false" >&2',
        '  exit 2',
        'fi',
        'case "$*" in',
        '  "--version")',
        '    if [ "$FAIL_ON_VERSION" = "1" ]; then',
        '      echo "pnpm --version should not run" >&2',
        '      exit 3',
        '    fi',
        '    if [ "$(pwd -P)" = "$PROJECT_ROOT" ]; then',
        '      echo "pnpm --version ran inside project" >&2',
        '      exit 4',
        '    fi',
        '    echo "12.29.0"',
        '    ;;',
        '  "view pnpm dist-tags --json")',
        '    if [ "$(pwd -P)" != "$PROJECT_ROOT" ]; then',
        '      echo "pnpm view ran outside project" >&2',
        '      exit 5',
        '    fi',
        '    if [ "$VIEW_FAIL" = "1" ]; then',
        '      echo \'{"error":{"message":"network disabled"}}\'',
        '      exit 1',
        '    fi',
        '    echo \'{"latest":"12.29.0","latest-12":"12.29.0"}\'',
        '    ;;',
        '  "self-update 12.29.0")',
        '    echo "output of self-update"',
        `    echo '${JSON.stringify({ name: 'x', packageManager: 'pnpm@12.29.0' })}' > package.json`,
        '    ;;',
        '  *)',
        '    echo "unexpected args: $*" >&2',
        '    exit 6',
        '    ;;',
        'esac',
        '',
      ].join('\n'),
      { mode: 0o755 },
    );
  });

  afterEach(() => {
    rmSync(root, { force: true, recursive: true });
  });

  /**
   * Runs the command inside the temporary project with the fake `pnpm` on PATH.
   *
   * @param extraEnv - Extra environment variables for the child process.
   * @param args - The arguments after `rites sync version pnpm`.
   * @returns The spawn result.
   */
  const runCli = (
    extraEnv: Record<string, string> = {},
    args: readonly string[] = [],
  ): SpawnSyncReturns<string> =>
    spawnSync(
      process.execPath,
      ['--import', tsxLoader, cli, 'sync', 'version', 'pnpm', ...args],
      {
        cwd: project,
        encoding: 'utf8',
        env: { PATH: bin, PROJECT_ROOT: project, ...extraEnv },
      },
    );

  it('runs pnpm --version outside the project and leaves pnpm-lock.yaml unchanged', () => {
    const { status, stderr, stdout } = runCli();

    expect(stderr).toBe('');
    expect(status).toBe(0);
    expect(stdout).toContain('📦 pnpm 12.29.0 runs in this project.');
    expect(stdout).toContain('✅ pnpm 12.29.0 is up to date.');
    expect(readFileSync(path.join(project, 'package.json'), 'utf8')).toBe(
      manifest,
    );
    expect(readFileSync(path.join(project, 'pnpm-lock.yaml'), 'utf8')).toBe(
      LOCKFILE_WITHOUT_PM_DEPS,
    );
    expect(
      readdirSync(project).toSorted((a, b) => a.localeCompare(b, 'en')),
    ).toEqual(['package.json', 'pnpm-lock.yaml']);
  });

  it('uses npm_config_user_agent without spawning pnpm --version and leaves pnpm-lock.yaml unchanged', () => {
    const { status, stderr, stdout } = runCli({
      FAIL_ON_VERSION: '1',
      npm_config_user_agent: 'pnpm/12.29.0 npm/? node/? linux x64',
    });

    expect(stderr).toBe('');
    expect(status).toBe(0);
    expect(stdout).toContain('📦 pnpm 12.29.0 runs in this project.');
    expect(readFileSync(path.join(project, 'pnpm-lock.yaml'), 'utf8')).toBe(
      LOCKFILE_WITHOUT_PM_DEPS,
    );
  });

  it('exits with 3 and leaves pnpm-lock.yaml unchanged when pnpm view fails', () => {
    const { status, stderr, stdout } = runCli({ VIEW_FAIL: '1' }, ['--json']);

    expect(status).toBe(3);
    expect(stdout).toBe('');
    expect(stderr).toContain('pnpm view failed:');
    expect(readFileSync(path.join(project, 'pnpm-lock.yaml'), 'utf8')).toBe(
      LOCKFILE_WITHOUT_PM_DEPS,
    );
  });

  it('prints plain JSON with --json, also when colors are forced', () => {
    const { status, stderr, stdout } = runCli({ FORCE_COLOR: '1' }, ['--json']);

    expect(stderr).toBe('');
    expect(status).toBe(0);
    expect(JSON.parse(stdout)).toMatchObject({ tool: 'pnpm', status: 'ok' });
  });

  it('keeps the output of pnpm self-update out of the JSON', () => {
    writeFileSync(
      path.join(project, 'package.json'),
      JSON.stringify({ name: 'x', packageManager: 'pnpm@12.28.0' }),
    );
    // The fake pnpm wants the variables that the read-only calls set.
    const { status, stderr, stdout } = runCli(
      {
        npm_config_manage_package_manager_versions: 'false',
        pnpm_config_manage_package_manager_versions: 'false',
      },
      ['--fix', '--json'],
    );

    expect(status).toBe(0);
    expect(JSON.parse(stdout)).toMatchObject({ fixed: true });
    expect(stderr).toContain('output of self-update');
  });

  it('exits with 2 for an unknown option, and with 3 without package.json', () => {
    const unknown = runCli({}, ['--json', '--nope']);

    expect(unknown.status).toBe(2);
    expect(unknown.stdout).toBe('');
    expect(unknown.stderr).toContain('--nope');

    rmSync(path.join(project, 'package.json'));
    const missing = runCli({}, ['--json']);

    expect(missing.status).toBe(3);
    expect(missing.stdout).toBe('');
    expect(missing.stderr).toContain('package.json does not exist');
  });
});

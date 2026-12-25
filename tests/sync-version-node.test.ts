/**
 * @file Tests the `rites sync version node` command, with a fixed list of
 * releases and a temporary folder.
 */

import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { runSyncVersionNode } from '../src/commands/sync/version/node/index.js';
import type { NodeRelease } from '../src/commands/sync/version/node/node-release.js';
import { parseReleases } from '../src/commands/sync/version/node/parse-releases.js';
import { planNodeVersion } from '../src/commands/sync/version/node/plan-node-version.js';
import { readNodeVersions } from '../src/commands/sync/version/node/read-node-versions.js';
import { run } from '../src/commands/sync/version/node/run.js';
import { writeNodeVersions } from '../src/commands/sync/version/node/write-node-versions.js';

const releases: readonly NodeRelease[] = [
  { lts: false, version: 'v29.0.0-alpha.1' },
  { lts: false, version: 'v27.1.0' },
  { lts: 'Lithium', version: 'v26.9.1' },
  { lts: 'Lithium', version: 'v26.15.0' },
  { lts: false, version: 'v26.1.0' },
  { lts: 'Krypton', version: 'v24.24.0' },
];

const every = { allowMajor: false, lts: false };
const onlyLts = { allowMajor: false, lts: true };

/**
 * Gives the fixed list of releases, instead of downloading it.
 *
 * @returns The same list for every test.
 */
function loadReleases(): Promise<readonly NodeRelease[]> {
  return Promise.resolve(releases);
}

describe('planNodeVersion', () => {
  it('finds the latest minor and patch of the same major', () => {
    expect(planNodeVersion('26.9.1', releases, every).expected).toEqual({
      engines: '>=26',
      nvmrc: '26.15.0',
    });
  });

  it('picks the latest release when .nvmrc is missing, skipping prereleases', () => {
    expect(planNodeVersion(undefined, releases, every)).toEqual({
      expected: { engines: '>=27', nvmrc: '27.1.0' },
      newerMajor: undefined,
    });
    expect(planNodeVersion(undefined, releases, onlyLts)).toEqual({
      expected: { engines: '>=26', nvmrc: '26.15.0' },
      newerMajor: undefined,
    });
  });

  it('reports the newest major of any kind, without prereleases', () => {
    expect(planNodeVersion('24.1.0', releases, every)).toEqual({
      expected: { engines: '>=24', nvmrc: '24.24.0' },
      newerMajor: 27,
    });
  });

  it('reports only a newer LTS major with lts', () => {
    expect(planNodeVersion('24.1.0', releases, onlyLts).newerMajor).toBe(26);
    expect(
      planNodeVersion('26.1.0', releases, onlyLts).newerMajor,
    ).toBeUndefined();
  });

  it('moves to the newest major with allowMajor', () => {
    const options = { allowMajor: true, lts: false };

    expect(planNodeVersion('24.1.0', releases, options)).toEqual({
      expected: { engines: '>=27', nvmrc: '27.1.0' },
      newerMajor: undefined,
    });
  });

  it('moves to the newest LTS major with lts and allowMajor', () => {
    const options = { allowMajor: true, lts: true };

    expect(planNodeVersion('24.1.0', releases, options).expected).toEqual({
      engines: '>=26',
      nvmrc: '26.15.0',
    });
  });

  it('never moves back to an older LTS major', () => {
    const options = { allowMajor: true, lts: true };

    expect(() => planNodeVersion('27.0.0', releases, options)).toThrow(
      'Node.js 27 has no LTS release.',
    );
  });

  it('refuses an alias in .nvmrc', () => {
    expect(() => planNodeVersion('lts/*', releases, every)).toThrow(
      'exact version',
    );
  });

  it('refuses a major without releases', () => {
    expect(() => planNodeVersion('99.0.0', releases, every)).toThrow(
      'Node.js 99 has no release.',
    );
  });
});

describe('parseReleases', () => {
  it('accepts a list of releases, with other fields too', () => {
    const data = [{ date: '2026-12-01', lts: false, version: 'v27.1.0' }];

    expect(parseReleases(data)).toEqual(data);
  });

  it.each([
    ['an object', {}],
    ['an empty list', []],
    ['a list with nothing in it', [null]],
    ['a release without a version', [{ lts: false }]],
    ['a release with a wrong lts', [{ lts: true, version: 'v27.1.0' }]],
  ])('refuses %s', (_, data) => {
    expect(() => parseReleases(data)).toThrow('did not send a list');
  });
});

describe('the files of a project', () => {
  const originalCwd = process.cwd();
  let root: string;

  beforeEach(() => {
    root = mkdtempSync(path.join(tmpdir(), 'sync-node-version-'));
    process.chdir(root);
    writeFileSync('.nvmrc', '24.1.0\n');
    writeFileSync(
      'package.json',
      '{"name":"x","engines":{"node":">=24","pnpm":">=12"},"private":true}',
    );
  });

  afterEach(() => {
    process.chdir(originalCwd);
    rmSync(root, { recursive: true });
  });

  it('reads both versions', () => {
    expect(readNodeVersions()).toEqual({
      engines: '>=24',
      nvmrc: '24.1.0',
    });
  });

  it('returns undefined for .nvmrc when it does not exist', () => {
    rmSync('.nvmrc');

    expect(readNodeVersions()).toEqual({
      engines: '>=24',
      nvmrc: undefined,
    });
  });

  it('fails when package.json is missing', () => {
    rmSync('package.json');

    expect(() => readNodeVersions()).toThrow(
      'package.json does not exist in the current folder.',
    );
  });

  it('writes both versions and keeps the other fields', () => {
    writeNodeVersions({ engines: '>=26', nvmrc: '26.15.0' });

    expect(readFileSync('.nvmrc', 'utf8')).toBe('26.15.0\n');
    const manifest = readFileSync('package.json', 'utf8');
    expect(JSON.parse(manifest)).toEqual({
      engines: { node: '>=26', pnpm: '>=12' },
      name: 'x',
      private: true,
    });
  });

  describe('run', () => {
    const log = vi.spyOn(console, 'log');
    const error = vi.spyOn(console, 'error');
    const warn = vi.spyOn(console, 'warn');

    beforeEach(() => {
      for (const spy of [log, error, warn]) {
        spy.mockReset().mockReturnValue();
      }
    });

    it('changes nothing without --fix, and says how to fix', async () => {
      const manifest = readFileSync('package.json', 'utf8');

      expect(await run({ args: ['--lts'], loadReleases })).toBe(1);
      expect(readFileSync('.nvmrc', 'utf8')).toBe('24.1.0\n');
      expect(readFileSync('package.json', 'utf8')).toBe(manifest);
      expect(error.mock.calls).toEqual([
        ['❌ Outdated:\n  .nvmrc: 24.1.0 -> 24.24.0'],
        ['💡 Run this command again with --fix to update.'],
      ]);
    });

    it('updates within the same major with --fix', async () => {
      const args = ['--lts', '--fix'];

      expect(await run({ args, loadReleases })).toBe(0);
      expect(readNodeVersions()).toEqual({
        engines: '>=24',
        nvmrc: '24.24.0',
      });
      expect(warn).toHaveBeenCalledWith(
        expect.stringContaining('Node.js 26 is available (LTS).'),
      );
    });

    it('moves to a newer major only with --allow-major', async () => {
      const args = ['--lts', '--fix', '--allow-major'];

      expect(await run({ args, loadReleases })).toBe(0);
      expect(readNodeVersions()).toEqual({
        engines: '>=26',
        nvmrc: '26.15.0',
      });
      expect(warn).not.toHaveBeenCalled();
    });

    it('reports missing .nvmrc and engines.node without --fix, and creates them with --fix in a subfolder', async () => {
      const pkgDir = path.join(root, 'packages', 'pkg-a');
      mkdirSync(pkgDir, { recursive: true });
      process.chdir(pkgDir);
      writeFileSync('package.json', '{"name":"pkg-a"}');

      expect(await run({ args: ['--lts'], loadReleases })).toBe(1);
      expect(existsSync('.nvmrc')).toBe(false);
      expect(readFileSync('package.json', 'utf8')).toBe('{"name":"pkg-a"}');
      expect(error.mock.calls).toEqual([
        [
          '❌ Outdated:\n  .nvmrc: missing -> 26.15.0\n  engines.node: missing -> >=26',
        ],
        ['💡 Run this command again with --fix to update.'],
      ]);

      expect(await run({ args: ['--lts', '--fix'], loadReleases })).toBe(0);
      expect(readFileSync('.nvmrc', 'utf8')).toBe('26.15.0\n');
      expect(JSON.parse(readFileSync('package.json', 'utf8'))).toEqual({
        engines: { node: '>=26' },
        name: 'pkg-a',
      });
    });

    it('passes when the versions are up to date', async () => {
      writeNodeVersions({ engines: '>=26', nvmrc: '26.15.0' });

      expect(await run({ args: ['--lts'], loadReleases })).toBe(0);
      expect(log).toHaveBeenCalledWith('✅ Node.js 26.15.0 is up to date.');
    });

    /**
     * Reads the JSON that the command printed, and checks that it printed
     * nothing else.
     *
     * @returns The parsed output.
     */
    function printedJson(): unknown {
      expect(log).toHaveBeenCalledOnce();
      expect(error).not.toHaveBeenCalled();
      expect(warn).not.toHaveBeenCalled();
      return JSON.parse(String(log.mock.calls[0]?.[0]));
    }

    it('prints only JSON with --json, and exits with 0 when up to date', async () => {
      writeNodeVersions({ engines: '>=26', nvmrc: '26.15.0' });

      expect(await run({ args: ['--lts', '--json'], loadReleases })).toBe(0);
      expect(printedJson()).toEqual({
        tool: 'node',
        current: { '.nvmrc': '26.15.0', 'engines.node': '>=26' },
        latest: '26.15.0',
        newerMajor: null,
        status: 'ok',
        fixed: false,
      });
    });

    it('reports an outdated version with --json, and changes nothing', async () => {
      expect(await run({ args: ['--lts', '--json'], loadReleases })).toBe(1);
      expect(printedJson()).toEqual({
        tool: 'node',
        current: { '.nvmrc': '24.1.0', 'engines.node': '>=24' },
        latest: '24.24.0',
        newerMajor: 26,
        status: 'outdated',
        fixed: false,
      });
      expect(readFileSync('.nvmrc', 'utf8')).toBe('24.1.0\n');
    });

    it('reports missing versions as null with --json', async () => {
      rmSync('.nvmrc');
      writeFileSync('package.json', '{"name":"x"}');

      expect(await run({ args: ['--lts', '--json'], loadReleases })).toBe(1);
      expect(printedJson()).toMatchObject({
        current: { '.nvmrc': null, 'engines.node': null },
        status: 'outdated',
      });
    });

    it.each(['24.24.0', '24.1.0'])(
      'reports a mismatch with --json when engines.node is not for .nvmrc %s',
      async (nvmrc) => {
        writeNodeVersions({ engines: '>=22', nvmrc });

        expect(await run({ args: ['--json'], loadReleases })).toBe(1);
        expect(printedJson()).toMatchObject({
          current: { '.nvmrc': nvmrc, 'engines.node': '>=22' },
          latest: '24.24.0',
          status: 'mismatch',
        });
      },
    );

    it('fixes the files with --fix --json, and says what it found', async () => {
      const args = ['--lts', '--fix', '--json'];

      expect(await run({ args, loadReleases })).toBe(0);
      expect(readNodeVersions()).toEqual({ engines: '>=24', nvmrc: '24.24.0' });
      expect(printedJson()).toMatchObject({
        current: { '.nvmrc': '24.1.0' },
        status: 'outdated',
        fixed: true,
      });
    });

    it('exits with 2 for an unknown option', async () => {
      expect(await runSyncVersionNode(['--json', '--nope'])).toBe(2);
      expect(log).not.toHaveBeenCalled();
      expect(error).toHaveBeenCalledWith(expect.stringContaining('--nope'));
    });

    it('exits with 3, without JSON, when package.json is missing', async () => {
      rmSync('package.json');

      expect(await runSyncVersionNode(['--json'])).toBe(3);
      expect(log).not.toHaveBeenCalled();
      expect(error).toHaveBeenCalledWith(
        '❌ rites: package.json does not exist in the current folder.',
      );
    });

    it('exits with 3 when nodejs.org does not answer', async () => {
      vi.stubGlobal('fetch', () =>
        Promise.reject(new TypeError('fetch failed')),
      );

      try {
        expect(await runSyncVersionNode(['--json'])).toBe(3);
      } finally {
        vi.unstubAllGlobals();
      }
      expect(log).not.toHaveBeenCalled();
      expect(error).toHaveBeenCalledWith(
        '❌ rites: https://nodejs.org/dist/index.json did not answer: fetch failed',
      );
    });

    it('prints the help and exits with 0', async () => {
      expect(await run({ args: ['--help'], loadReleases })).toBe(0);
      expect(log).toHaveBeenCalledWith(
        expect.stringContaining('Usage: rites sync version node'),
      );
    });

    it('refuses an unknown flag', async () => {
      await expect(run({ args: ['--update'], loadReleases })).rejects.toThrow(
        '--update',
      );
    });
  });
});

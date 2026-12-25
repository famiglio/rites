/**
 * @file Tests the `rites sync version plugin` command, with manifests in a
 * temporary folder.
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

import { runSyncVersionPlugin as run } from '../src/commands/sync/version/plugin/index.js';
import {
  type ManifestFile,
  MANIFESTS,
} from '../src/commands/sync/version/plugin/manifests.js';
import { setVersion } from '../src/commands/sync/version/plugin/set-version.js';

const [antigravity, claude, agentPlugins] = MANIFESTS;
const SCHEMA = 'https://agent-plugins.org/schemas/1.0.0/plugin.schema.json';

describe('setVersion', () => {
  it('adds the version right after the name', () => {
    const fields = setVersion({ license: 'MIT', name: 'x' }, '1.4.0');

    expect(Object.entries(fields)).toEqual([
      ['name', 'x'],
      ['version', '1.4.0'],
      ['license', 'MIT'],
    ]);
  });

  it('keeps $schema first, followed by name and version', () => {
    const fields = setVersion(
      { $schema: SCHEMA, license: 'MIT', name: 'x', version: '1.2.0' },
      '1.4.0',
    );

    expect(Object.entries(fields)).toEqual([
      ['$schema', SCHEMA],
      ['name', 'x'],
      ['version', '1.4.0'],
      ['license', 'MIT'],
    ]);
  });

  it('replaces the old version', () => {
    expect(setVersion({ name: 'x', version: '1.3.0' }, '1.4.0')).toEqual({
      name: 'x',
      version: '1.4.0',
    });
  });

  it('does not add a name that is missing', () => {
    expect(Object.keys(setVersion({}, '1.4.0'))).toEqual(['version']);
  });
});

/**
 * Writes `package.json` or a plugin manifest in the current folder, creating
 * its parent folder if needed.
 *
 * @param file - The file to write.
 * @param content - The text to write.
 */
function write(file: 'package.json' | ManifestFile, content: string): void {
  switch (file) {
    case '.antigravity-plugin/plugin.json': {
      mkdirSync('.antigravity-plugin', { recursive: true });
      writeFileSync('.antigravity-plugin/plugin.json', content);
      break;
    }
    case '.claude-plugin/plugin.json': {
      mkdirSync('.claude-plugin', { recursive: true });
      writeFileSync('.claude-plugin/plugin.json', content);
      break;
    }
    case 'package.json': {
      writeFileSync('package.json', content);
      break;
    }
    case 'plugin.json': {
      writeFileSync('plugin.json', content);
      break;
    }
  }
}

/**
 * Reads `package.json` or a plugin manifest in the current folder.
 *
 * @param file - The file to read.
 * @returns Its text.
 */
function read(file: 'package.json' | ManifestFile): string {
  switch (file) {
    case '.antigravity-plugin/plugin.json': {
      return readFileSync('.antigravity-plugin/plugin.json', 'utf8');
    }
    case '.claude-plugin/plugin.json': {
      return readFileSync('.claude-plugin/plugin.json', 'utf8');
    }
    case 'package.json': {
      return readFileSync('package.json', 'utf8');
    }
    case 'plugin.json': {
      return readFileSync('plugin.json', 'utf8');
    }
  }
}

describe('run', () => {
  const originalCwd = process.cwd();
  const log = vi.spyOn(console, 'log');
  const error = vi.spyOn(console, 'error');
  const warn = vi.spyOn(console, 'warn');
  let root: string;

  beforeEach(() => {
    for (const spy of [log, error, warn]) spy.mockReset().mockReturnValue();
    root = mkdtempSync(path.join(tmpdir(), 'sync-plugin-version-'));
    process.chdir(root);
    write('package.json', '{"name":"x","version":"1.4.0"}');
    write(antigravity, '{"name":"x","license":"MIT"}');
    write(claude, '{"name":"x","version":"1.3.0"}');
    write(agentPlugins, `{"$schema":"${SCHEMA}","name":"x","version":"1.2.0"}`);
  });

  afterEach(() => {
    process.chdir(originalCwd);
    rmSync(root, { recursive: true });
  });

  it('changes nothing without --fix, and says how to fix', () => {
    expect(run([])).toBe(1);
    expect(read(antigravity)).toBe('{"name":"x","license":"MIT"}');
    expect(read(claude)).toBe('{"name":"x","version":"1.3.0"}');
    expect(read(agentPlugins)).toBe(
      `{"$schema":"${SCHEMA}","name":"x","version":"1.2.0"}`,
    );
    expect(error.mock.calls).toEqual([
      [
        `❌ Different from package.json:\n  ${antigravity}: missing -> 1.4.0\n  ${claude}: 1.3.0 -> 1.4.0\n  ${agentPlugins}: 1.2.0 -> 1.4.0`,
      ],
      ['💡 Run this command again with --fix to update.'],
    ]);
  });

  it('writes the version in every manifest with --fix', () => {
    expect(run(['--fix'])).toBe(0);
    expect(read(antigravity)).toBe(
      '{\n  "name": "x",\n  "version": "1.4.0",\n  "license": "MIT"\n}\n',
    );
    expect(JSON.parse(read(claude))).toEqual({ name: 'x', version: '1.4.0' });
    expect(read(agentPlugins)).toBe(
      `{\n  "$schema": "${SCHEMA}",\n  "name": "x",\n  "version": "1.4.0"\n}\n`,
    );
    expect(run([])).toBe(0);
  });

  it('does not write a manifest that has the right version', () => {
    const manifest = '{"version":"1.4.0","name":"x"}';
    write(claude, manifest);

    expect(run(['--fix'])).toBe(0);
    expect(read(claude)).toBe(manifest);
  });

  it('warns when one manifest is missing and syncs the present ones without creating the missing one', () => {
    rmSync('.claude-plugin', { recursive: true });

    expect(run([])).toBe(1);
    expect(warn).toHaveBeenCalledWith(
      `⚠️ Skipping ${claude}, which does not exist in the current folder.`,
    );
    expect(error.mock.calls).toEqual([
      [
        `❌ Different from package.json:\n  ${antigravity}: missing -> 1.4.0\n  ${agentPlugins}: 1.2.0 -> 1.4.0`,
      ],
      ['💡 Run this command again with --fix to update.'],
    ]);

    expect(run(['--fix'])).toBe(0);
    expect(JSON.parse(read(antigravity))).toEqual({
      license: 'MIT',
      name: 'x',
      version: '1.4.0',
    });
    expect(JSON.parse(read(agentPlugins))).toEqual({
      $schema: SCHEMA,
      name: 'x',
      version: '1.4.0',
    });
    expect(existsSync(claude)).toBe(false);
  });

  it('fails when no plugin manifest exists in the current folder', () => {
    rmSync('.antigravity-plugin', { recursive: true });
    rmSync('.claude-plugin', { recursive: true });
    rmSync('plugin.json');

    expect(() => run([])).toThrow(
      'No plugin manifest found in the current folder.',
    );
  });

  it('fails when package.json is missing', () => {
    rmSync('package.json');

    expect(() => run([])).toThrow(
      'package.json does not exist in the current folder.',
    );
  });

  it.each(['{"name":"x"}', '{"version":""}', '{"version":14}'])(
    'refuses a package.json without a version: %s',
    (content) => {
      write('package.json', content);

      expect(() => run(['--fix'])).toThrow('package.json must have a version');
    },
  );

  it.each(['not JSON', '[]', 'null'])(
    'names the manifest that it cannot use, and writes nothing: %s',
    (content) => {
      write(claude, content);

      expect(() => run(['--fix'])).toThrow(claude);
      expect(read(antigravity)).not.toContain('version');
    },
  );

  it('prints the help, and changes nothing', () => {
    expect(run(['--help'])).toBe(0);
    expect(log.mock.calls[0]?.[0]).toContain(
      'Usage: rites sync version plugin',
    );
    expect(read(claude)).toBe('{"name":"x","version":"1.3.0"}');
  });

  it('says when every manifest has the version', () => {
    expect(run(['--fix'])).toBe(0);
    log.mockClear();

    expect(run([])).toBe(0);
    expect(log.mock.calls).toEqual([
      ['✅ Every plugin manifest has version 1.4.0.'],
    ]);
  });

  it('refuses an unknown flag', () => {
    expect(() => run(['--update'])).toThrow('--update');
  });
});

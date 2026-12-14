/**
 * @file Tests of the arguments of the `rites settings` command: the help, a
 * missing or unknown target, an option of the other target, and an unknown
 * option. The settings themselves are tested in `repository-settings.test.ts`
 * and `write-ruleset.test.ts`.
 */

import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import process from 'node:process';

import { afterEach, describe, expect, it, vi } from 'vitest';

import { main } from '../src/cli.js';
import { runSettings } from '../src/commands/settings.js';

afterEach(() => {
  vi.restoreAllMocks();
});

describe('runSettings', () => {
  it('prints its help with --help', async () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});

    expect(await runSettings(['ruleset', '--help'])).toBe(0);
    expect(log.mock.calls[0]?.[0]).toContain('Usage: rites settings ruleset');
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

  it('exits with 1 for the removed repo target', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});

    expect(await runSettings(['repo'])).toBe(1);
    expect(error.mock.calls[0]?.[0]).toContain('unknown target "repo"');
  });

  it('exits with 1 for --write with --apply', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});

    expect(await runSettings(['ruleset', '--write', '--apply'])).toBe(1);
    expect(error.mock.calls[0]?.[0]).toContain('not both');
  });

  it('rejects an unknown option', async () => {
    await expect(runSettings(['ruleset', '--dry-run'])).rejects.toThrow(
      /Unknown option/u,
    );
  });

  it('is a command of rites', async () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});

    expect(await main(['settings', '--help'])).toBe(0);
    expect(log.mock.calls[0]?.[0]).toContain('Usage: rites settings ruleset');
  });
});

describe('runSettings in a repository', () => {
  let root = '';

  afterEach(async () => {
    await rm(root, { recursive: true, force: true });
  });

  /**
   * Creates a repository with one workflow, and runs the command in it.
   *
   * @returns The repository root.
   */
  async function createRepository(): Promise<string> {
    root = await mkdtemp(path.join(tmpdir(), 'rites-settings-'));
    await mkdir(path.join(root, '.github/workflows'), { recursive: true });
    await writeFile(
      path.join(root, '.github/workflows/test.yml'),
      'on: pull_request\njobs:\n  test:\n    runs-on: ubuntu-latest\n    steps: []\n',
    );
    vi.spyOn(process, 'cwd').mockReturnValue(root);
    vi.spyOn(console, 'log').mockImplementation(() => {});

    return root;
  }

  it('writes the ruleset file with --write', async () => {
    const folder = await createRepository();

    expect(await runSettings(['ruleset', '--write'])).toBe(0);
    expect(
      await readFile(
        path.join(folder, '.github/rulesets/protect-default-branch.json'),
        'utf8',
      ),
    ).toContain('"context": "test"');
  });

  it('stops --apply when the ruleset file is not up to date', async () => {
    const folder = await createRepository();
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});

    expect(await runSettings(['ruleset', '--apply'])).toBe(1);
    expect(error.mock.calls[0]?.[0]).toContain(
      'is not up to date with the workflows',
    );
    await expect(
      readFile(
        path.join(folder, '.github/rulesets/protect-default-branch.json'),
      ),
    ).rejects.toThrow(/ENOENT/u);
  });
});

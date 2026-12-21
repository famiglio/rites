/**
 * @file Tests the fcp script: checking and copying files and folders by path,
 * glob pattern, and `npm:` path inside an installed package, plus CLI flags.
 */

import { spawnSync, type SpawnSyncReturns } from 'node:child_process';
import { existsSync } from 'node:fs';
import {
  lstat,
  mkdir,
  mkdtemp,
  readFile,
  rm,
  symlink,
  writeFile,
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { checkCopies, copyFiles, planCopies, run } from './fcp.ts';

const script = path.join(import.meta.dirname, 'fcp.ts');
const temp = { root: '' };

/**
 * Writes a file under the test folder, creating its parent folders.
 *
 * @param relativePath - The path of the file under the test folder.
 * @param content - The text to write.
 */
async function write(relativePath: string, content: string): Promise<void> {
  const file = path.join(temp.root, relativePath);

  await mkdir(path.dirname(file), { recursive: true });
  // A test helper: a fixed name inside the temporary folder of the test.
  // nosec: AIK_ts_generic_path_traversal
  await writeFile(file, content);
}

/**
 * Reads a file under the test folder.
 *
 * @param relativePath - The path of the file under the test folder.
 * @returns The text of the file.
 */
async function read(relativePath: string): Promise<string> {
  // A test helper: a fixed name inside the temporary folder of the test.
  // nosec: AIK_ts_generic_path_traversal
  return readFile(path.join(temp.root, relativePath), 'utf8');
}

/**
 * Installs a fake package under the test folder's `node_modules`.
 *
 * @param name - The package name.
 * @param files - The files of the package, by path inside it.
 */
async function install(
  name: string,
  files: Readonly<Record<string, string>>,
): Promise<void> {
  await write(`node_modules/${name}/package.json`, JSON.stringify({ name }));

  for (const [file, content] of Object.entries(files)) {
    await write(`node_modules/${name}/${file}`, content);
  }
}

/**
 * Runs the script from the command line in the test folder.
 *
 * @param args - The command-line arguments.
 * @returns The spawn result.
 */
function runCli(...args: string[]): SpawnSyncReturns<string> {
  return spawnSync(process.execPath, [script, ...args], {
    cwd: temp.root,
    encoding: 'utf8',
  });
}

beforeEach(async () => {
  temp.root = await mkdtemp(path.join(tmpdir(), 'fcp-'));
});

afterEach(async () => {
  vi.restoreAllMocks();
  await rm(temp.root, { force: true, recursive: true });
});

describe('copyFiles', () => {
  it('copies a file into a folder that does not exist yet', async () => {
    await write('a.txt', 'a');

    const operations = await copyFiles(['a.txt'], ['out'], { cwd: temp.root });

    expect(await read('out/a.txt')).toBe('a');
    expect(operations).toEqual([
      {
        destination: path.join(temp.root, 'out', 'a.txt'),
        source: path.join(temp.root, 'a.txt'),
      },
    ]);
  });

  it('copies a folder with its content and replaces existing files', async () => {
    await write('shared/config/x.json', 'new');
    await write('out/config/x.json', 'old');

    await copyFiles(['shared/config'], ['out'], { cwd: temp.root });

    expect(await read('out/config/x.json')).toBe('new');
  });

  it('copies every matched source into every matched folder', async () => {
    await write('src/a.md', 'a');
    await write('src/b.md', 'b');
    await write('src/c.txt', 'c');
    await mkdir(path.join(temp.root, 'packages/one'), { recursive: true });
    await mkdir(path.join(temp.root, 'packages/two'), { recursive: true });
    await write('packages/file.txt', 'not a folder');

    const operations = await copyFiles(['src/*.md'], ['packages/*'], {
      cwd: temp.root,
    });

    expect(operations).toHaveLength(4);

    for (const folder of ['one', 'two']) {
      expect(await read(`packages/${folder}/a.md`)).toBe('a');
      expect(await read(`packages/${folder}/b.md`)).toBe('b');
      expect(existsSync(path.join(temp.root, `packages/${folder}/c.txt`))).toBe(
        false,
      );
    }
  });

  it('copies a source once when two patterns match it', async () => {
    await write('a.txt', 'a');

    const operations = await copyFiles(['a.txt', '*.txt'], ['out'], {
      cwd: temp.root,
    });

    expect(operations).toHaveLength(1);
  });

  it('never copies a folder into itself', async () => {
    await write('dir/a.txt', 'a');

    const operations = await copyFiles(['dir'], ['dir'], { cwd: temp.root });

    expect(operations).toEqual([]);
    expect(existsSync(path.join(temp.root, 'dir/dir'))).toBe(false);
  });

  it('copies nothing when a pattern matches nothing', async () => {
    await expect(
      copyFiles(['*.missing'], ['out'], { cwd: temp.root }),
    ).resolves.toEqual([]);
    expect(existsSync(path.join(temp.root, 'out'))).toBe(false);
  });

  it('rejects a literal source that does not exist', async () => {
    await expect(
      copyFiles(['missing.txt'], ['out'], { cwd: temp.root }),
    ).rejects.toThrow('Source path does not exist: missing.txt');
  });

  it('rejects two sources with the same name in one folder', async () => {
    await write('one/a.txt', '1');
    await write('two/a.txt', '2');

    await expect(
      copyFiles(['one/a.txt', 'two/a.txt'], ['out'], { cwd: temp.root }),
    ).rejects.toThrow(/both copy to/u);
    expect(existsSync(path.join(temp.root, 'out'))).toBe(false);
  });

  it('rejects overlapping destination trees', async () => {
    await write('src/config/a.txt', '1');
    await write('other/a.txt', '2');

    await expect(
      copyFiles(['src/config', 'other/a.txt'], ['out', 'out/config'], {
        cwd: temp.root,
      }),
    ).rejects.toThrow(/overlap/u);
    expect(existsSync(path.join(temp.root, 'out'))).toBe(false);
  });

  it('rejects an explicit target that is a regular file', async () => {
    await write('a.txt', 'a');
    await write('out', 'file');

    await expect(
      copyFiles(['a.txt'], ['out'], { cwd: temp.root }),
    ).rejects.toThrow('Target path is not a directory: out');
  });
});

describe('copyFiles with npm: sources', () => {
  it('copies a file from a scoped package', async () => {
    await install('@scope/pkg', { 'a.txt': 'a' });

    await copyFiles(['npm:@scope/pkg/a.txt'], ['out'], { cwd: temp.root });

    expect(await read('out/a.txt')).toBe('a');
  });

  it('expands a glob pattern inside the package', async () => {
    await install('plain', { 'a.txt': 'a', 'b.txt': 'b', 'c.md': 'c' });

    const operations = await copyFiles(['npm:plain/*.txt'], ['out'], {
      cwd: temp.root,
    });

    expect(operations).toHaveLength(2);
    expect(await read('out/b.txt')).toBe('b');
    expect(existsSync(path.join(temp.root, 'out/c.md'))).toBe(false);
  });

  it('finds the package from a folder below the one that installs it', async () => {
    await install('plain', { 'a.txt': 'a' });
    await mkdir(path.join(temp.root, 'packages/app'), { recursive: true });

    await copyFiles(['npm:plain/a.txt'], ['out'], {
      cwd: path.join(temp.root, 'packages/app'),
    });

    expect(await read('packages/app/out/a.txt')).toBe('a');
  });

  it('copies a linked package as a folder, not as a link', async () => {
    await write(
      'store/linked/package.json',
      JSON.stringify({ name: 'linked' }),
    );
    await write('store/linked/a.txt', 'a');
    await mkdir(path.join(temp.root, 'node_modules'), { recursive: true });
    await symlink(
      path.join(temp.root, 'store/linked'),
      path.join(temp.root, 'node_modules/linked'),
      'dir',
    );

    await copyFiles(['npm:linked'], ['out'], { cwd: temp.root });

    const copied = await lstat(path.join(temp.root, 'out/linked'));

    expect(copied.isDirectory()).toBe(true);
    expect(await read('out/linked/a.txt')).toBe('a');
  });

  it('copies the file even when the exports do not list it', async () => {
    await write(
      'node_modules/exported/package.json',
      JSON.stringify({ exports: { './x': './x.js' }, name: 'exported' }),
    );

    await copyFiles(['npm:exported/package.json'], ['out'], { cwd: temp.root });

    expect(await read('out/package.json')).toContain('"exported"');
  });

  it('rejects a package that is not installed', async () => {
    await expect(
      copyFiles(['npm:@scope/missing/a.txt'], ['out'], { cwd: temp.root }),
    ).rejects.toThrow('Package is not installed: @scope/missing');
  });

  it.each(['npm:', 'npm:@scope', 'npm:../x', 'npm:*/a.txt'])(
    'rejects the invalid package name in %s',
    async (source) => {
      await expect(
        copyFiles([source], ['out'], { cwd: temp.root }),
      ).rejects.toThrow(`Invalid package name in ${source}`);
    },
  );

  it('rejects a path that leaves the package folder', async () => {
    await install('plain', {});
    await write('secret.txt', 'secret');

    await expect(
      copyFiles(['npm:plain/../../secret.txt'], ['out'], { cwd: temp.root }),
    ).rejects.toThrow(
      'Source path leaves its package: npm:plain/../../secret.txt',
    );
    expect(existsSync(path.join(temp.root, 'out'))).toBe(false);
  });

  it('rejects a file that the package does not have', async () => {
    await install('plain', {});

    await expect(
      copyFiles(['npm:plain/nope.txt'], ['out'], { cwd: temp.root }),
    ).rejects.toThrow('Source path does not exist: npm:plain/nope.txt');
  });

  it.skipIf(process.platform === 'win32')(
    'rejects a symlink inside the package that escapes the package folder',
    async () => {
      await install('plain', {});
      await write('secret.txt', 'secret');
      await mkdir(path.join(temp.root, 'node_modules/plain/escape'), {
        recursive: true,
      });
      await symlink(
        path.join(temp.root, 'secret.txt'),
        path.join(temp.root, 'node_modules/plain/escape/secret.txt'),
      );

      await expect(
        copyFiles(['npm:plain/escape/secret.txt'], ['out'], {
          cwd: temp.root,
        }),
      ).rejects.toThrow(
        'Source path leaves its package: npm:plain/escape/secret.txt',
      );
      await expect(
        copyFiles(['npm:plain/escape'], ['out'], { cwd: temp.root }),
      ).rejects.toThrow('Source path leaves its package: npm:plain/escape');
      expect(existsSync(path.join(temp.root, 'out'))).toBe(false);
    },
  );
});

describe('checkCopies', () => {
  it('detects missing, differing, and matching files and folders', async () => {
    await write('src/same.txt', 'same');
    await write('out/same.txt', 'same');
    await write('src/diff.txt', 'new');
    await write('out/diff.txt', 'old');
    await write('src/missing.txt', 'x');
    await write('src/dir/nested.txt', '1');
    await write('out/dir/nested.txt', '2');

    const operations = await planCopies(
      ['src/same.txt', 'src/diff.txt', 'src/missing.txt', 'src/dir'],
      ['out'],
      { cwd: temp.root },
    );
    const outdated = await checkCopies(operations);

    expect(
      outdated.map(({ destination }) => path.basename(destination)),
    ).toEqual(['diff.txt', 'missing.txt', 'dir']);
  });

  it('detects a directory where a file is expected and vice versa', async () => {
    await write('src/item', 'file');
    await write('out/item/inside.txt', 'dir');

    const operations = await planCopies(['src/item'], ['out'], {
      cwd: temp.root,
    });

    expect(await checkCopies(operations)).toHaveLength(1);
  });
});

describe('run', () => {
  it('changes nothing without --fix and exits with 1 when outdated', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});

    await write('a.txt', 'new');
    await write('out/a.txt', 'old');

    const code = await run(['-f', 'a.txt', '-t', 'out', '-t', 'missing'], {
      cwd: temp.root,
    });

    expect(code).toBe(1);
    expect(await read('out/a.txt')).toBe('old');
    expect(existsSync(path.join(temp.root, 'missing'))).toBe(false);
    expect(error.mock.calls[0]?.[0]).toContain('Outdated:');
    expect(error.mock.calls[1]?.[0]).toBe(
      'Run this script again with --fix to update.',
    );
  });

  it('passes without --fix when every destination is up to date', async () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});

    await write('a.txt', 'same');
    await write('out/a.txt', 'same');

    expect(await run(['-f', 'a.txt', '-t', 'out'], { cwd: temp.root })).toBe(0);
    expect(log).toHaveBeenCalledWith('Up to date (1).');
  });

  it('copies and prints each copy with --fix', async () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});

    await write('a.txt', 'a');

    const code = await run(
      [
        '--fix',
        '-f',
        path.join(temp.root, 'a.txt'),
        '--to',
        path.join(temp.root, 'out'),
      ],
      { cwd: temp.root },
    );

    expect(code).toBe(0);
    expect(await read('out/a.txt')).toBe('a');
    expect(log).toHaveBeenCalledWith(
      `Copied: ${path.join(temp.root, 'a.txt')} -> ${path.join(temp.root, 'out', 'a.txt')}`,
    );
  });

  it('warns and exits with 0 when nothing matches', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    expect(await run(['-f', '*.none', '-t', '.'], { cwd: temp.root })).toBe(0);
    expect(warn).toHaveBeenCalledWith(
      'fcp: no source or target folder matched.',
    );
  });

  it('exits with 1 when --from or --to is missing', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});

    expect(await run(['-f', 'a.txt'], { cwd: temp.root })).toBe(1);
    expect(error.mock.calls[0]?.[0]).toContain('--from and --to are required');
  });

  it('prints its help with --help', async () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});

    expect(await run(['--help'], { cwd: temp.root })).toBe(0);
    expect(log.mock.calls[0]?.[0]).toContain('Usage: node scripts/fcp.ts');
  });

  it('rejects an unknown option', async () => {
    await expect(run(['--nope'], { cwd: temp.root })).rejects.toThrow(
      /Unknown option/u,
    );
  });

  it('replaces a conflicting directory or file destination on --fix', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(console, 'log').mockImplementation(() => {});

    await write('src/item', 'file');
    await write('out/item/inside.txt', 'dir');

    expect(await run(['-f', 'src/item', '-t', 'out'], { cwd: temp.root })).toBe(
      1,
    );
    expect(
      await run(['--fix', '-f', 'src/item', '-t', 'out'], { cwd: temp.root }),
    ).toBe(0);
    expect(await read('out/item')).toBe('file');
    expect(await run(['-f', 'src/item', '-t', 'out'], { cwd: temp.root })).toBe(
      0,
    );

    await rm(path.join(temp.root, 'src'), { force: true, recursive: true });
    await write('src/item/inside.txt', 'new-dir');

    expect(await run(['-f', 'src/item', '-t', 'out'], { cwd: temp.root })).toBe(
      1,
    );
    expect(
      await run(['--fix', '-f', 'src/item', '-t', 'out'], { cwd: temp.root }),
    ).toBe(0);
    expect(await read('out/item/inside.txt')).toBe('new-dir');
    expect(await run(['-f', 'src/item', '-t', 'out'], { cwd: temp.root })).toBe(
      0,
    );
  });
});

describe('command line', () => {
  it('checks without changing files and writes only with --fix', async () => {
    await write('a.txt', 'hello');

    const checkResult = runCli('-f', 'a.txt', '-t', 'out');

    expect(checkResult.status).toBe(1);
    expect(existsSync(path.join(temp.root, 'out'))).toBe(false);
    expect(checkResult.stderr).toContain('Outdated:');

    const fixResult = runCli('--fix', '-f', 'a.txt', '-t', 'out');

    expect(fixResult.status).toBe(0);
    expect(await read('out/a.txt')).toBe('hello');
  });

  it('prints only the message of an error', () => {
    const { status, stderr } = runCli('-f', 'missing.txt', '-t', 'out');

    expect(status).toBe(1);
    expect(stderr).toBe('Source path does not exist: missing.txt\n');
  });
});

/**
 * @file Tests of the `rites sync` command: copying files and folders by path
 * by glob pattern and by `npm:` path inside an installed package, the errors it reports, and its exit codes. Each test
 * works in its own folder in the system's temporary folder.
 */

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

import { copyFiles } from '../src/commands/sync/copy-files.js';
import { runSync } from '../src/commands/sync/index.js';
import { splitPatterns } from '../src/commands/sync/split-patterns.js';

/**
The folder of the running test, in the system's temporary folder.
*/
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
  await writeFile(file, content);
}

/**
 * Reads a file under the test folder.
 *
 * @param relativePath - The path of the file under the test folder.
 * @returns The text of the file.
 */
async function read(relativePath: string): Promise<string> {
  return readFile(path.join(temp.root, relativePath), 'utf8');
}

beforeEach(async () => {
  temp.root = await mkdtemp(path.join(tmpdir(), 'rites-sync-'));
});

afterEach(async () => {
  vi.restoreAllMocks();
  await rm(temp.root, { recursive: true, force: true });
});

describe('copyFiles', () => {
  it('copies a file into a folder that does not exist yet', async () => {
    await write('a.txt', 'a');

    const operations = await copyFiles(['a.txt'], ['out'], { cwd: temp.root });

    expect(await read('out/a.txt')).toBe('a');
    expect(operations).toEqual([
      {
        source: path.join(temp.root, 'a.txt'),
        destination: path.join(temp.root, 'out', 'a.txt'),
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
});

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
      JSON.stringify({ name: 'exported', exports: { './x': './x.js' } }),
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
});

describe('splitPatterns', () => {
  it('splits patterns on commas', () => {
    expect(splitPatterns('.gitattributes,.gitignore')).toEqual([
      '.gitattributes',
      '.gitignore',
    ]);
  });

  it('keeps commas inside braces and brackets', () => {
    expect(splitPatterns('src/{a,b}.ts,packages/[a,b]/**')).toEqual([
      'src/{a,b}.ts',
      'packages/[a,b]/**',
    ]);
  });

  it('keeps commas in nested braces', () => {
    expect(splitPatterns('src/{a,{b,c}}.ts,out')).toEqual([
      'src/{a,{b,c}}.ts',
      'out',
    ]);
  });

  it('skips empty entries', () => {
    expect(splitPatterns('a.txt,,b.txt,')).toEqual(['a.txt', 'b.txt']);
  });
});

describe('runSync', () => {
  it('copies and prints each copy', async () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});

    await write('a.txt', 'a');

    const code = await runSync([
      '-o',
      path.join(temp.root, 'a.txt'),
      '--dest',
      path.join(temp.root, 'out'),
    ]);

    expect(code).toBe(0);
    expect(await read('out/a.txt')).toBe('a');
    expect(log).toHaveBeenCalledWith(
      `✅ Copied: ${path.join(temp.root, 'a.txt')} -> ${path.join(temp.root, 'out', 'a.txt')}`,
    );
  });

  it('copies comma-separated origins and destinations', async () => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
    await write('a.txt', 'a');
    await write('b.txt', 'b');
    await mkdir(path.join(temp.root, 'one'));
    await mkdir(path.join(temp.root, 'two'));

    const code = await runSync([
      '-o',
      `${path.join(temp.root, 'a.txt')},${path.join(temp.root, 'b.txt')}`,
      '-d',
      `${path.join(temp.root, 'one')},${path.join(temp.root, 'two')}`,
    ]);

    expect(code).toBe(0);
    expect(await read('one/a.txt')).toBe('a');
    expect(await read('one/b.txt')).toBe('b');
    expect(await read('two/a.txt')).toBe('a');
    expect(await read('two/b.txt')).toBe('b');
  });

  it('keeps a brace glob in one pattern when values are comma-separated', async () => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(process, 'cwd').mockReturnValue(temp.root);
    await write('src/a.ts', 'a');
    await write('src/b.ts', 'b');
    await write('src/c.js', 'c');

    const code = await runSync(['-o', 'src/{a,b}.ts', '-d', 'out']);

    expect(code).toBe(0);
    expect(await read('out/a.ts')).toBe('a');
    expect(await read('out/b.ts')).toBe('b');
    expect(existsSync(path.join(temp.root, 'out/c.js'))).toBe(false);
  });

  it('shows what it would create and replace with --dry-run, and copies nothing', async () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(process, 'cwd').mockReturnValue(temp.root);
    await write('shared/a.txt', 'new');
    await write('shared/deep/b.txt', 'b');
    await mkdir(path.join(temp.root, 'shared/empty'));
    await write('out/shared/a.txt', 'old');

    const code = await runSync(['-o', 'shared', '-d', 'out', '--dry-run']);
    const from = path.join(temp.root, 'shared');
    const to = path.join(temp.root, 'out/shared');

    expect(code).toBe(0);
    expect(log.mock.calls.map(([line]) => String(line))).toEqual([
      `Would replace: ${path.join(from, 'a.txt')} -> ${path.join(to, 'a.txt')}`,
      `Would create: ${path.join(from, 'deep/b.txt')} -> ${path.join(to, 'deep/b.txt')}`,
      `Would create: ${path.join(from, 'empty')} -> ${path.join(to, 'empty')}`,
      'Dry run: nothing was copied.',
    ]);
    expect(await read('out/shared/a.txt')).toBe('old');
    expect(existsSync(path.join(to, 'deep'))).toBe(false);
    expect(existsSync(path.join(to, 'empty'))).toBe(false);
  });

  it('does not follow a link inside a folder with --dry-run', async () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(process, 'cwd').mockReturnValue(temp.root);
    await mkdir(path.join(temp.root, 'shared'));
    await symlink(
      path.join(temp.root, 'shared'),
      path.join(temp.root, 'shared/loop'),
      'dir',
    );

    expect(await runSync(['-o', 'shared', '-d', 'out', '--dry-run'])).toBe(0);
    expect(log.mock.calls).toEqual([
      [
        `Would create: ${path.join(temp.root, 'shared/loop')} -> ${path.join(temp.root, 'out/shared/loop')}`,
      ],
      ['Dry run: nothing was copied.'],
    ]);
  });

  it('does not create the target folder with --dry-run', async () => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(process, 'cwd').mockReturnValue(temp.root);
    await write('a.txt', 'a');

    expect(await runSync(['-o', 'a.txt', '-d', 'out', '--dry-run'])).toBe(0);
    expect(existsSync(path.join(temp.root, 'out'))).toBe(false);
  });

  it.each([
    ['a file with a folder', 'item/a.txt', 'out/item'],
    ['a folder with a file', 'item', 'out/item/a.txt'],
  ])(
    'refuses to replace %s, with and without --dry-run',
    async (message, source, target) => {
      vi.spyOn(process, 'cwd').mockReturnValue(temp.root);
      await write(source, 'new');
      await write(target, 'old');

      await expect(
        runSync(['-o', 'item', '-d', 'out', '--dry-run']),
      ).rejects.toThrow(`Cannot replace ${message}`);
      await expect(runSync(['-o', 'item', '-d', 'out'])).rejects.toThrow();
      expect(await read(target)).toBe('old');
    },
  );

  it('warns and exits with 0 when nothing matches', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    expect(
      await runSync(['-o', path.join(temp.root, '*.none'), '-d', temp.root]),
    ).toBe(0);
    expect(warn).toHaveBeenCalledWith(
      '⚠️ rites sync: no source or target folder matched.',
    );
  });

  it('exits with 1 when --origin or --dest is missing', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});

    expect(await runSync(['-o', 'a.txt'])).toBe(1);
    expect(error.mock.calls[0]?.[0]).toContain(
      '--origin and --dest are required',
    );
  });

  it('rejects the old flags', async () => {
    await expect(runSync(['-f', 'a.txt', '-t', 'out'])).rejects.toThrow(
      /Unknown option/u,
    );
  });

  it('prints its help with --help', async () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});

    expect(await runSync(['--help'])).toBe(0);
    expect(log.mock.calls[0]?.[0]).toContain('Usage: rites sync');
    expect(log.mock.calls[0]?.[0]).toContain(
      'rites sync -o .gitattributes,.gitignore -d .,packages/**',
    );
  });

  it('rejects an unknown option', async () => {
    await expect(runSync(['--nope'])).rejects.toThrow(/Unknown option/u);
  });
});

/**
 * @file Tests the safe-path helper, with files and symlinks in a temporary
 * folder.
 */

import {
  mkdirSync,
  mkdtempSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { afterAll, afterEach, beforeEach, describe, expect, it } from 'vitest';

import { isInside } from '../src/lib/safe-path/is-inside.js';
import { readInsideCwd } from '../src/lib/safe-path/read-inside-cwd.js';
import { resolveInsideCwd } from '../src/lib/safe-path/resolve-inside-cwd.js';

const originalCwd = process.cwd();
const temporary = mkdtempSync(path.join(tmpdir(), 'safe-path-'));
const realTemporary = realpathSync(temporary);
const root = path.join(realTemporary, 'project');
const outside = path.join(realTemporary, 'outside');

beforeEach(() => {
  mkdirSync(root, { recursive: true });
  process.chdir(root);
});

afterEach(() => {
  process.chdir(originalCwd);
  rmSync(root, { force: true, recursive: true });
  rmSync(outside, { force: true, recursive: true });
});

afterAll(() => {
  rmSync(temporary, { recursive: true });
});

describe('isInside', () => {
  it('accepts the folder itself and paths inside it', () => {
    const folder = path.join(realTemporary, 'app');

    expect(isInside(folder, folder)).toBe(true);
    expect(isInside(folder, path.join(folder, 'file.txt'))).toBe(true);
    expect(isInside(folder, path.join(folder, 'sub', 'file.txt'))).toBe(true);
  });

  it('rejects sibling folders that share a prefix', () => {
    const folder = path.join(realTemporary, 'app');
    const sibling = path.join(realTemporary, 'app-secret', 'file.txt');

    expect(isInside(folder, sibling)).toBe(false);
  });

  it('handles a folder path ending with a separator', () => {
    const rootFolder = path.parse(realTemporary).root;

    expect(isInside(rootFolder, path.join(rootFolder, 'tmp'))).toBe(true);
  });
});

describe('resolveInsideCwd', () => {
  it('resolves relative, nested, and absolute paths inside the current folder', () => {
    mkdirSync(path.join(root, 'sub'));
    const nested = path.join(root, 'sub', 'a.txt');
    writeFileSync(nested, 'hello');

    expect(resolveInsideCwd('.')).toBe(root);
    expect(resolveInsideCwd('sub/a.txt')).toBe(nested);
    expect(resolveInsideCwd(nested)).toBe(nested);
  });

  it.each(['..', '../outside', path.join(outside, 'secret.txt')])(
    'rejects a path outside the current folder: %s',
    (target) => {
      mkdirSync(outside, { recursive: true });

      expect(() => resolveInsideCwd(target)).toThrow(
        'must stay inside the current folder',
      );
    },
  );

  it('rejects a symlink pointing outside the current folder', () => {
    mkdirSync(outside, { recursive: true });
    symlinkSync(outside, path.join(root, 'escape'));

    expect(() => resolveInsideCwd('escape')).toThrow(
      'must stay inside the current folder',
    );
  });
});

describe('readInsideCwd', () => {
  it('reads relative, nested, and absolute files inside the current folder', () => {
    mkdirSync(path.join(root, 'nested'));
    const file = path.join(root, 'nested', 'note.txt');
    writeFileSync(file, 'content');

    expect(readInsideCwd('nested/note.txt')).toBe('content');
    expect(readInsideCwd(file)).toBe('content');
  });

  it('refuses reading the current folder itself', () => {
    expect(() => readInsideCwd('.')).toThrow(
      'must stay inside the current folder',
    );
  });

  it.each(['../outside/secret.txt', path.join(outside, 'secret.txt')])(
    'refuses reading a file outside the current folder: %s',
    (target) => {
      mkdirSync(outside, { recursive: true });
      writeFileSync(path.join(outside, 'secret.txt'), 'secret');

      expect(() => readInsideCwd(target)).toThrow(
        'must stay inside the current folder',
      );
    },
  );

  it('refuses a symlinked file pointing outside the current folder', () => {
    mkdirSync(outside, { recursive: true });
    const secret = path.join(outside, 'secret.txt');
    writeFileSync(secret, 'secret');
    symlinkSync(secret, path.join(root, 'link.txt'));

    expect(() => readInsideCwd('link.txt')).toThrow(
      'must stay inside the current folder',
    );
  });
});

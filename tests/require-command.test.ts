/**
 * @file Tests the require-command helper, with commands in a temporary folder.
 */

import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { hasCommand } from '../src/lib/external-command/has-command.js';
import { requireCommand } from '../src/lib/external-command/require-command.js';

const help = {
  reason: 'The rite needs it to draw.',
  url: 'https://example.com/install',
};

describe('require-command', () => {
  let root: string;

  beforeEach(() => {
    root = mkdtempSync(path.join(tmpdir(), 'require-command-'));
  });

  afterEach(() => {
    rmSync(root, { recursive: true });
  });

  it('finds a command in any folder of PATH', () => {
    writeFileSync(path.join(root, 'draw'), '', { mode: 0o755 });
    const folders = [path.join(root, 'missing'), root];

    expect(hasCommand('draw', { PATH: folders.join(path.delimiter) })).toBe(
      true,
    );
  });

  it('finds a command with an extension of PATHEXT', () => {
    writeFileSync(path.join(root, 'draw.EXE'), '', { mode: 0o755 });

    expect(hasCommand('draw', { PATH: root, PATHEXT: '.COM;.EXE' })).toBe(true);
    expect(hasCommand('draw', { PATH: root })).toBe(false);
  });

  it('does not find a command that is missing', () => {
    expect(hasCommand('draw', { PATH: root })).toBe(false);
    expect(hasCommand('draw', { PATH: '' })).toBe(false);
    expect(hasCommand('draw', {})).toBe(false);
  });

  it('does not take a folder for a command', () => {
    mkdirSync(path.join(root, 'draw'));

    expect(hasCommand('draw', { PATH: root })).toBe(false);
  });

  it.skipIf(process.platform === 'win32')(
    'does not take a file that cannot run for a command',
    () => {
      writeFileSync(path.join(root, 'draw'), '', { mode: 0o644 });

      expect(hasCommand('draw', { PATH: root })).toBe(false);
    },
  );

  it('says which command is missing, why, and where to get it', () => {
    expect(() => {
      requireCommand('draw', help, { PATH: root });
    }).toThrow(
      'The command "draw" is not installed, or is not in PATH. The rite needs it to draw.\nSummon it into your PATH, then cast this rite again: https://example.com/install',
    );
  });

  it('lets the script continue when the command is there', () => {
    writeFileSync(path.join(root, 'draw'), '', { mode: 0o755 });

    expect(() => {
      requireCommand('draw', help, { PATH: root });
    }).not.toThrow();
  });
});

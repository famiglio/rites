/**
 * @file Tests of the program runner: the check that the needed programs are
 * installed, and the errors of a program that fails or cannot start.
 */

import { chmod, mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  assertInstalled,
  isInstalled,
  runProgram,
} from '../src/run-program.js';

describe('assertInstalled', () => {
  it('passes when every program is installed', () => {
    expect(() => {
      assertInstalled('rites test', ['gh', 'git'], () => true);
    }).not.toThrow();
  });

  it('names the missing program and how to install it', () => {
    expect(() => {
      assertInstalled(
        'rites test',
        ['gh', 'git'],
        (program) => program === 'git',
      );
    }).toThrow(
      'rites test needs gh, which is not installed. Install it first:\n  gh: Install the GitHub CLI from https://cli.github.com.',
    );
  });

  it('names every missing program', () => {
    expect(() => {
      assertInstalled('rites test', ['gh', 'git'], () => false);
    }).toThrow(
      'rites test needs gh and git, which are not installed. Install them first:\n  gh: Install the GitHub CLI from https://cli.github.com.\n  git: Install Git.',
    );
  });
});

describe('runProgram', () => {
  it('finds Git, which the tests need', () => {
    expect(isInstalled('git')).toBe(true);
  });

  it('returns the output without the final line break', () => {
    expect(runProgram('git', ['--version'])).toMatch(/^git version \S+$/u);
  });

  it('keeps a space at the end of a path', async () => {
    const parent = await mkdtemp(path.join(tmpdir(), 'rites-run-program-'));
    const checkout = path.join(parent, 'repo ');

    try {
      await mkdir(checkout);
      runProgram('git', ['init', '--quiet'], { cwd: checkout });

      expect(
        runProgram('git', ['rev-parse', '--show-toplevel'], { cwd: checkout }),
      ).toMatch(/repo $/u);
    } finally {
      await rm(parent, { recursive: true, force: true });
    }
  });

  it('throws the standard error of a failing program', () => {
    expect(() => runProgram('git', ['no-such-command'])).toThrow(
      /no-such-command/u,
    );
  });
});

describe('isInstalled', () => {
  let folder: string | undefined;

  afterEach(async () => {
    vi.unstubAllEnvs();

    if (folder === undefined) {
      return;
    }

    await rm(folder, { recursive: true, force: true });
    folder = undefined;
  });

  it('returns false when the program is not found', () => {
    vi.stubEnv('PATH', '');

    expect(isInstalled('gh')).toBe(false);
  });

  it.skipIf(process.platform === 'win32')(
    'throws when the program is found but cannot start',
    async () => {
      folder = await mkdtemp(path.join(tmpdir(), 'rites-run-program-'));
      const program = path.join(folder, 'gh');

      await writeFile(program, '#!/bin/sh\n');
      await chmod(program, 0o644);
      vi.stubEnv('PATH', folder);

      expect(() => isInstalled('gh')).toThrow(/^Cannot start gh: /u);
    },
  );
});

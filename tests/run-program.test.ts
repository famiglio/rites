/**
 * @file Tests of the program runner: the check that the needed programs are
 * installed, and the errors of a program that fails or cannot start.
 */

import { describe, expect, it } from 'vitest';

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

  it('returns the trimmed output', () => {
    expect(runProgram('git', ['--version'])).toMatch(/^git version \S+$/u);
  });

  it('throws the standard error of a failing program', () => {
    expect(() => runProgram('git', ['no-such-command'])).toThrow(
      /no-such-command/u,
    );
  });
});

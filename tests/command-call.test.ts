/**
 * @file Tests the command-call helper, with a command in a temporary folder.
 */

import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { commandCall } from '../src/lib/external-command/command-call.js';

describe('command-call', () => {
  let root: string;

  beforeEach(() => {
    root = mkdtempSync(path.join(tmpdir(), 'command-call-'));
  });

  afterEach(() => {
    rmSync(root, { recursive: true });
  });

  it('starts the command without a shell outside Windows', () => {
    expect(commandCall('draw', ['--size', '2'], 'linux')).toEqual({
      args: ['--size', '2'],
      file: 'draw',
      shell: false,
    });
  });

  it('starts the command with a shell on Windows', () => {
    expect(commandCall('draw', ['--size', '2'], 'win32')).toEqual({
      args: [],
      file: 'draw --size 2',
      shell: true,
    });
  });

  it.each(['a b', 'a&b', '%PATH%', '"a"', 'a\nb', ''])(
    'refuses the argument %j on every system',
    (text) => {
      expect(() => commandCall('draw', [text], 'win32')).toThrow('not safe');
      expect(() => commandCall('draw', [text], 'linux')).toThrow('not safe');
    },
  );

  it('runs a command the way this system installs it', () => {
    writeFileSync(path.join(root, 'draw'), '#!/bin/sh\necho "drew $*"\n', {
      mode: 0o755,
    });
    writeFileSync(path.join(root, 'draw.cmd'), '@echo drew %*\r\n');
    const { args, file, shell } = commandCall('draw', ['--size', '2']);
    const { status, stdout } = spawnSync(file, args, {
      encoding: 'utf8',
      env: {
        ...process.env,
        PATH: `${root}${path.delimiter}${process.env['PATH'] ?? ''}`,
      },
      shell,
    });

    expect(stdout.trim()).toBe('drew --size 2');
    expect(status).toBe(0);
  });
});

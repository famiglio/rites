/**
 * @file Tests the run-checked helper, with a command in a temporary folder.
 */

import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { runChecked } from '../src/lib/external-command/run-checked.js';

describe('run-checked', () => {
  let root: string;
  let env: NodeJS.ProcessEnv;

  // The command is installed as npm does it: a shell script, and a `.cmd` file
  // for Windows, which both start the same JavaScript file.
  beforeEach(() => {
    root = mkdtempSync(path.join(tmpdir(), 'run checked-'));
    env = {
      ...process.env,
      PATH: `${root}${path.delimiter}${process.env['PATH'] ?? ''}`,
    };
    writeFileSync(
      path.join(root, 'draw.mjs'),
      'const args = process.argv.slice(2);\nif (args[0] === "fail") { console.error("no paper"); process.exit(3); }\nconsole.log(JSON.stringify(args));\n',
    );
    writeFileSync(
      path.join(root, 'draw'),
      '#!/bin/sh\nexec node "$(dirname "$0")/draw.mjs" "$@"\n',
      { mode: 0o755 },
    );
    writeFileSync(path.join(root, 'draw.cmd'), '@node "%~dp0draw.mjs" %*\r\n');
  });

  afterEach(() => {
    rmSync(root, { recursive: true });
  });

  it.each(['a b', 'a&b', 'a|b', '(a)', 'a;b', '$HOME', 'è'])(
    'passes the argument %j as it is, on every system',
    (text) => {
      const output = runChecked('draw', ['--name', text], { env });

      expect(JSON.parse(output)).toEqual(['--name', text]);
    },
  );

  it('stops when the command fails, and says why', () => {
    expect(() => runChecked('draw', ['fail'], { env })).toThrow(
      /^Command failed: draw fail\nno paper$/u,
    );
  });

  it('stops when the command does not exist', () => {
    expect(() => runChecked('no-such-command', [], { env })).toThrow(
      'Could not run no-such-command',
    );
  });
});

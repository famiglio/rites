/**
 * @file Tests the `rites validate standards` command, with standards in a
 * temporary folder.
 */

import { spawnSync, type SpawnSyncReturns } from 'node:child_process';
import {
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { afterAll, afterEach, beforeEach, describe, expect, it } from 'vitest';

import { validateStandards } from '../src/commands/validate/standards/validate-standards.js';

const cli = path.join(import.meta.dirname, '..', 'src', 'index.ts');
const tsxLoader = import.meta.resolve('tsx');
const index = `# Standards

| Standard             | Summary          |
| -------------------- | ---------------- |
| [Colors](colors.md)  | Colors are calm. |
`;
const rule = `### \`dark-theme\`

A page **must** have a dark theme.

**Why:** white pages are hard to read at night.

Good:

\`\`\`css
color: white;
\`\`\`

Bad: a page with only one theme.
`;
const standard = `---
summary: Colors are calm.
---

# Colors

We choose colors that everyone can read.

## Rules

${rule}`;

const originalCwd = process.cwd();
const temporary = mkdtempSync(path.join(tmpdir(), 'validate-standards-'));
const realTemporary = realpathSync(temporary);
const root = path.join(realTemporary, 'project');
const outside = path.join(realTemporary, 'outside');

beforeEach(() => {
  mkdirSync(root, { recursive: true });
  process.chdir(root);
  write('standards/README.md', index);
  write('standards/colors.md', standard);
});

afterEach(() => {
  process.chdir(originalCwd);
  rmSync(root, { recursive: true });
  rmSync(outside, { force: true, recursive: true });
});

afterAll(() => {
  rmSync(temporary, { recursive: true });
});

/**
 * Writes a file inside the current working folder, with its parent folders.
 *
 * @param file - The path, relative to the current folder.
 * @param content - The text to write.
 */
function write(file: string, content: string): void {
  const cwd = path.resolve(process.cwd());
  const base = realpathSync(cwd);
  const candidate = path.resolve(cwd, file);
  const lexical = path.relative(cwd, candidate);
  if (lexical === '' || lexical.startsWith('..') || path.isAbsolute(lexical)) {
    throw new Error(`"${file}" must stay inside "${cwd}".`);
  }
  mkdirSync(path.dirname(candidate), { recursive: true });
  const realDir = realpathSync(path.dirname(candidate));
  const target = path.join(realDir, path.basename(candidate));
  const relative = path.relative(base, target);
  const prefix = base.endsWith(path.sep) ? base : base + path.sep;
  if (
    relative === '' ||
    relative.startsWith('..') ||
    path.isAbsolute(relative) ||
    !target.startsWith(prefix)
  ) {
    throw new Error(`"${file}" must stay inside "${base}".`);
  }
  writeFileSync(target, content);
}

/**
 * Validates the current folder.
 *
 * @returns Each problem, as the command prints it.
 */
function validate(): string[] {
  return validateStandards().problems.map(
    ({ file, line, message }) => `${file}:${line}: ${message}`,
  );
}

/**
 * Runs the command in a given folder.
 *
 * @param cwd - The folder where the command runs.
 * @param args - The arguments of the command line.
 * @returns The exit code and the output.
 */
function runIn(cwd: string, ...args: string[]): SpawnSyncReturns<string> {
  return spawnSync(
    process.execPath,
    ['--import', tsxLoader, cli, 'validate', 'standards', ...args],
    { cwd, encoding: 'utf8' },
  );
}

/**
 * Runs the command in the temporary folder.
 *
 * @param args - The arguments of the command line.
 * @returns The exit code and the output.
 */
function run(...args: string[]): SpawnSyncReturns<string> {
  return runIn(root, ...args);
}

describe('validateStandards', () => {
  it('accepts a standard with every part', () => {
    expect(validateStandards()).toEqual({ count: 1, problems: [] });
  });

  it('accepts exceptions after the rules, and Windows line endings', () => {
    const text = `${standard}\n## Exceptions\n\nPages to print.\n`;
    write('standards/colors.md', text.replaceAll('\n', '\r\n'));

    expect(validate()).toEqual([]);
  });

  it.each([
    ['no frontmatter', /^---.*?---\n/su, '', 'frontmatter'],
    ['an empty summary', 'Colors are calm.', '', 'frontmatter'],
    ['a frontmatter that is not valid', 'Colors are', '"Colors', 'frontmatter'],
    ['no title', '# Colors\n', '', 'one title'],
    ['two titles', '## Rules', '# Again\n\n## Rules', 'one title'],
    [
      'no introduction',
      'We choose colors that everyone can read.',
      '',
      'introduction',
    ],
    [
      'an unknown section',
      '## Rules',
      '## Notes\n\n## Rules',
      '"Notes, Rules"',
    ],
    ['no rules', rule, '', 'at least one rule'],
    [
      'a name without backticks',
      '`dark-theme`',
      'dark-theme',
      'inside backticks',
    ],
    ['a name of one word', '`dark-theme`', '`dark`', 'two to four'],
    ['a name of five words', '`dark-theme`', '`a-b-c-d-e`', 'two to four'],
    [
      'a name with capital letters',
      '`dark-theme`',
      '`Dark-theme`',
      'lowercase',
    ],
    ['no must', '**must**', 'must', '**must** or **must not**'],
    ['advice', '**must**', '**must** and **should**', 'Leave advice out'],
    ['no reason', '**Why:**', 'Because', 'the reason'],
    ['an empty reason', / white pages.*night\./u, '', 'the reason'],
    ['no good example', 'Good:', 'Fine:', 'a good example'],
    ['no bad example', 'Bad:', 'Ugly:', 'a bad example'],
  ])('refuses %s', (_, search, replacement, message) => {
    write(
      'standards/colors.md',
      standard.replace(search, () => replacement),
    );

    expect(validate()).toEqual([expect.stringContaining(message)]);
  });

  it('refuses the parts of a rule in another order', () => {
    const swapped = standard
      .replace('Good:', 'Later:')
      .replace('Bad:', 'Good:')
      .replace('Later:', 'Bad:');
    write('standards/colors.md', swapped);

    expect(validate()).toEqual([expect.stringContaining('reason first')]);
  });

  it('refuses a name that is used twice, and says where', () => {
    write('standards/colors.md', `${standard}\n${rule}`);

    expect(validate()).toEqual([
      'standards/colors.md:25: `dark-theme`: The name `dark-theme` is used twice.',
    ]);
  });

  it('does not take the text of an example for a part of the rule', () => {
    const hidden = standard
      .replace('Bad:', 'Ugly:')
      .replace('color: white;', '### `other-rule`\n\nBad: a trap.');
    write('standards/colors.md', hidden);

    expect(validate()).toEqual([expect.stringContaining('a bad example')]);
  });

  it('refuses a standard that the index does not list', () => {
    write('standards/README.md', '# Standards\n');

    expect(validate()).toEqual([expect.stringContaining('Add the standard')]);
  });

  it('refuses another summary in the index', () => {
    write('standards/README.md', index.replace('are calm', 'are loud'));

    expect(validate()).toEqual([
      'standards/README.md:5: The summary must be the same as in standards/colors.md: "Colors are calm."',
    ]);
  });

  it('refuses a row of the index without its standard', () => {
    write('standards/README.md', `${index}| [Sounds](sounds.md) | Quiet. |\n`);

    expect(validate()).toEqual([
      expect.stringContaining('standards/sounds.md, which does not exist'),
    ]);
  });

  it('accepts references that exist, in any folder', () => {
    write(
      'skills/write-css/SKILL.md',
      'Follow `colors/dark-theme`, [here](../../standards/colors.md#dark-theme).\n',
    );
    write('README.md', 'See [the rules](standards/colors.md#rules).\n');

    expect(validate()).toEqual([]);
  });

  it.each([
    [
      'a rule',
      'Follow `colors/light-theme`.',
      'no rule with the name `light-theme`',
    ],
    [
      'a section, named as a rule',
      'Follow `colors/rules`.',
      'no rule with the name `rules`',
    ],
    ['an anchor', 'See [it](standards/colors.md#light-theme).', '#light-theme'],
    ['a standard', 'See [it](./standards/sounds.md).', 'standards/sounds.md'],
    [
      'an anchor, in a link with a title',
      'See [it](standards/colors.md#light-theme "Colors").',
      '#light-theme',
    ],
    [
      'a standard, in a link with a title in single quotes',
      "See [it](standards/sounds.md 'Sounds').",
      'standards/sounds.md',
    ],
    [
      'a standard, in a link with a title in parentheses',
      'See [it](standards/sounds.md (Sounds)).',
      'standards/sounds.md',
    ],
  ])('refuses a reference to %s that does not exist', (_, text, message) => {
    write('AGENTS.md', `# Agents\n\n${text}\n`);

    expect(validate()).toEqual([expect.stringContaining(message)]);
    expect(validate()[0]).toMatch(/^AGENTS\.md:3: /u);
  });

  it.each([
    'https://example.org/guide.md',
    'HTTPS://example.org/guide.md#start',
    '//example.org/guide.md',
  ])('does not take %s for a standard', (url) => {
    write('standards/colors.md', `${standard}\nSee [Guide](${url}).\n`);

    expect(validate()).toEqual([]);
  });

  it('accepts a link with a title to an anchor that exists', () => {
    write('README.md', 'See [it](standards/colors.md#dark-theme "Colors").\n');

    expect(validate()).toEqual([]);
  });

  it('checks the rules that the exceptions name', () => {
    const text = `${standard}\n## Exceptions\n\nA page to print can skip `;
    write('standards/colors.md', `${text}\`dark-theme\`.\n`);
    expect(validate()).toEqual([]);

    write('standards/colors.md', `${text}\`light-theme\`.\n`);
    expect(validate()).toEqual([
      'standards/colors.md:27: The standard has no rule with the name `light-theme`.',
    ]);
  });

  it.each(['.coderabbit.yaml', '.github/workflows/test.yml', '.github/a.md'])(
    'checks the rules that %s names',
    (file) => {
      write(file, '# See `colors/light-theme`.\n');

      expect(validate()).toEqual([expect.stringContaining(`${file}:1: `)]);
    },
  );

  it('ignores the paths of folders, examples and the changelog', () => {
    write('colors/light-blue/notes.txt', '');
    write('README.md', 'Open `colors/light-blue`, or `actions/checkout`.\n');
    write(
      'docs/guide.md',
      '1. Write:\n\n   ```md\n   `colors/old-rule`\n   ```\n',
    );
    write('CHANGELOG.md', 'Removed `colors/old-rule`.\n');
    write('node_modules/a/README.md', 'See `colors/old-rule`.\n');

    expect(validate()).toEqual([]);
  });

  it('refuses a symlinked standard that points outside the current folder', () => {
    mkdirSync(outside, { recursive: true });
    const external = path.join(outside, 'secret.md');
    writeFileSync(external, standard);
    symlinkSync(external, path.join(root, 'standards', 'secret.md'));

    expect(() => validateStandards()).toThrow('must stay inside');
  });
});

describe('rites validate standards', () => {
  it('passes, and changes nothing', () => {
    const { status, stdout } = run();

    expect(status).toBe(0);
    expect(stdout).toBe('✅ Every standard is valid (1).\n');
    expect(readdirSync(root)).toEqual(['standards']);
    expect(readFileSync(path.join(root, 'standards/colors.md'), 'utf8')).toBe(
      standard,
    );
  });

  it('works when invoked from a subfolder', () => {
    const sub = path.join(root, 'packages', 'pkg-a');
    mkdirSync(path.join(sub, 'standards'), { recursive: true });
    writeFileSync(path.join(sub, 'standards', 'README.md'), index);
    writeFileSync(path.join(sub, 'standards', 'colors.md'), standard);

    const { status, stdout } = runIn(sub);

    expect(status).toBe(0);
    expect(stdout).toBe('✅ Every standard is valid (1).\n');
  });

  it('fails with the place of the problem, and how to fix it', () => {
    write('standards/colors.md', standard.replace('Bad:', 'Ugly:'));
    const { status, stderr } = run();

    expect(status).toBe(1);
    expect(stderr).toContain(
      'standards/colors.md:11: `dark-theme`: Add a bad example, after "Bad:".',
    );
    expect(stderr).toContain('"Write a standard" in standards/README.md');
  });

  it('prints only a message without a standards folder', () => {
    rmSync(path.join(root, 'standards'), { recursive: true });
    const { status, stderr } = run();

    expect(status).toBe(1);
    expect(stderr).toContain(
      'standards/README.md does not exist in the current folder.',
    );
    expect(stderr).not.toContain('    at ');
  });

  it('prints the help', () => {
    const { status, stdout } = run('--help');

    expect(status).toBe(0);
    expect(stdout).toContain('Usage: rites validate standards');
  });

  it('refuses an unknown flag', () => {
    const { status, stderr } = run('--fix');

    expect(status).toBe(1);
    expect(stderr).toContain('--fix');
  });
});

/**
 * @file Tests of the `rites validate skills` command, with skills in a temporary folder.
 */

import { execFileSync } from 'node:child_process';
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

import {
  afterAll,
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';

import { createIgnore } from '../src/commands/validate/skills/find/create-ignore.js';
import { findSkills } from '../src/commands/validate/skills/find/find-skills.js';
import { runValidateSkills } from '../src/commands/validate/skills/index.js';
import { validateSkill } from '../src/commands/validate/skills/validate-skill.js';

const description =
  'Reviews a pull request for bugs. Use when the user asks to review a PR.';
const body = '# Review code\n\n1. Read the whole diff.\n';

const originalCwd = process.cwd();
const temporary = mkdtempSync(path.join(tmpdir(), 'validate-skills-'));
const realTemporary = realpathSync(temporary);
const root = path.join(realTemporary, 'project');
const outside = path.join(realTemporary, 'outside');

beforeEach(() => {
  mkdirSync(root);
  process.chdir(root);
});

afterEach(() => {
  process.chdir(originalCwd);
  rmSync(root, { recursive: true });
  rmSync(outside, { force: true, recursive: true });
  rmSync(path.join(realTemporary, 'plugin.json'), { force: true });
});

afterAll(() => {
  rmSync(temporary, { recursive: true });
});

/**
 * Writes a file inside the current working folder, with its parent folders.
 *
 * @param file - The path, relative to the current folder.
 * @param content - The text to write. Empty by default.
 * @returns The absolute path.
 */
function write(file: string, content = ''): string {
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
  return target;
}

/**
 * Writes a skill that is valid, except for the given parts.
 *
 * @param folder - The folder of the skill, relative to the temporary folder.
 * @param parts - What to change.
 * @param parts.fields - The frontmatter.
 * @param parts.text - The body.
 * @returns The absolute path of its `SKILL.md`.
 */
function writeSkill(
  folder: string,
  parts: { fields?: string; text?: string } = {},
): string {
  const name = path.basename(folder);
  const fields = parts.fields ?? `name: ${name}\ndescription: ${description}`;
  return write(
    `${folder}/SKILL.md`,
    `---\n${fields}\n---\n\n${parts.text ?? body}`,
  );
}

/**
 * Finds skills, with paths relative to the temporary folder.
 *
 * @param locations - Where to look.
 * @param ignore - The values of `--ignore`.
 * @param shouldUseGitignore - Whether to skip what Git ignores.
 * @returns The relative paths.
 */
function find(
  locations: string[],
  ignore: string[] = [],
  shouldUseGitignore = false,
): string[] {
  const isIgnored = createIgnore({
    ignore,
    includeGitignore: shouldUseGitignore,
  });
  return findSkills(locations, isIgnored).map((file) =>
    path.relative(root, file).replaceAll(path.sep, '/'),
  );
}

/**
 * Lists the rules that a skill breaks.
 *
 * @param file - The path of its `SKILL.md`.
 * @returns The rules, without duplicates.
 */
function brokenRules(file: string): string[] {
  return [...new Set(validateSkill(file).map(({ rule }) => rule))];
}

describe('findSkills', () => {
  beforeEach(() => {
    writeSkill('skills/review-code');
    writeSkill('skills/old/write-tests');
    writeSkill('other/fix-bugs');
  });

  it('finds every skill in a folder', () => {
    expect(find(['.'])).toEqual([
      'other/fix-bugs/SKILL.md',
      'skills/old/write-tests/SKILL.md',
      'skills/review-code/SKILL.md',
    ]);
  });

  it.each(['skills', 'skills/**', 'skills/**/SKILL.md'])(
    'looks only in %s',
    (location) => {
      expect(find([location])).toEqual([
        'skills/old/write-tests/SKILL.md',
        'skills/review-code/SKILL.md',
      ]);
    },
  );

  it('looks in the folders that a glob matches', () => {
    expect(find(['skills/review-*'])).toEqual(['skills/review-code/SKILL.md']);
  });

  it('refuses a location that does not exist', () => {
    expect(() => find(['skils'])).toThrow('"skils" is not a file');
  });

  it('accepts a glob that matches nothing', () => {
    expect(find(['missing/**'])).toEqual([]);
  });

  it.each(['skills/old', './skills/old/', '^skills/old$', 'write-.*'])(
    'ignores %s',
    (ignore) => {
      const expected = ['skills/review-code/SKILL.md'];

      expect(find(['skills'], [ignore])).toEqual(expected);
      expect(find(['skills/**'], [ignore])).toEqual(expected);
      expect(find(['skills/**/SKILL.md'], [ignore])).toEqual(expected);
    },
  );

  it('accepts more than one value to ignore', () => {
    expect(find(['.'], ['other', 'old'])).toEqual([
      'skills/review-code/SKILL.md',
    ]);
  });

  it('refuses a value to ignore that is not valid', () => {
    expect(() => find(['.'], ['['])).toThrow('--ignore "["');
  });

  it('ignores what Git ignores only when asked', () => {
    execFileSync('git', ['init', '--quiet'], { cwd: root });
    write('.gitignore', 'old/\nfix-*\n');

    expect(find(['.'])).toHaveLength(3);
    expect(find(['.'], [], true)).toEqual(['skills/review-code/SKILL.md']);
    expect(find(['skills/**'], [], true)).toEqual([
      'skills/review-code/SKILL.md',
    ]);
  });

  it('finds a skill with the wrong case, but not a page about skills', () => {
    const fields = `---\nname: a\n---\n`;
    write('wrong/write-docs/skill.md', fields);
    write('wrong/docs/skill.md', '# Skills\n');

    expect(find(['wrong'])).toEqual(['wrong/write-docs/skill.md']);
  });

  it.each(['..', '../outside', '../*', outside])(
    'refuses a location outside the current folder: %s',
    (location) => {
      mkdirSync(outside, { recursive: true });

      expect(() => find([location])).toThrow('must stay inside');
    },
  );

  it('refuses a symlink inside the current folder that points outside', () => {
    mkdirSync(outside, { recursive: true });
    symlinkSync(outside, path.join(root, 'link-outside'));

    expect(() => find(['link-outside'])).toThrow('must stay inside');
  });

  it.each(['../outside', outside])(
    'refuses an --ignore path outside the current folder: %s',
    (ignore) => {
      mkdirSync(outside, { recursive: true });

      expect(() => find(['.'], [ignore])).toThrow('must stay inside');
    },
  );

  it('refuses an --ignore symlink that points outside the current folder', () => {
    mkdirSync(outside, { recursive: true });
    symlinkSync(outside, path.join(root, 'link-outside'));

    expect(() => find(['.'], ['link-outside'])).toThrow('must stay inside');
  });
});

describe('validateSkill', () => {
  it('accepts a valid skill, with every optional field', () => {
    const file = writeSkill('review-code', {
      fields: `name: review-code\ndescription: >-\n  ${description}\nlicense: MIT\ncompatibility: Needs Git\nallowed-tools: Read\nmetadata:\n  version: "1.0"`,
      text: `${body}2. Use the [list](references/list.md#bugs).\n`,
    });
    write('review-code/references/list.md');
    write('review-code/assets/template.md');
    write('review-code/scripts/run.ts');

    expect(validateSkill(file)).toEqual([]);
  });

  it('accepts Windows line endings', () => {
    writeSkill('review-code');
    const crlf = readFileSync(
      path.join(root, 'review-code/SKILL.md'),
      'utf8',
    ).replaceAll('\n', '\r\n');
    const file = write('review-code/SKILL.md', crlf);

    expect(validateSkill(file)).toEqual([]);
  });

  it.each([
    ['Review-Code', 'valid-name'],
    ['review--code', 'valid-name'],
    ['review-code-', 'valid-name'],
    ['ask-claude', 'valid-name'],
    [`review-${'a'.repeat(58)}`, 'valid-name'],
    ['review', 'verb-and-object'],
    ['reviewing-code', 'verb-and-object'],
  ])('refuses the name %s', (name, rule) => {
    expect(brokenRules(writeSkill(name))).toEqual([rule]);
  });

  it.each(['spring-clean', 'bring-code', 'ping-server', 'sling-code'])(
    'accepts the name %s, whose verb only ends like a gerund',
    (name) => {
      expect(brokenRules(writeSkill(name))).toEqual([]);
    },
  );

  it('refuses a gerund whose only other vowel is a y', () => {
    expect(brokenRules(writeSkill('trying-code'))).toEqual(['verb-and-object']);
  });

  it('refuses a name that is not the name of the folder', () => {
    const fields = `name: write-tests\ndescription: ${description}`;

    expect(brokenRules(writeSkill('review-code', { fields }))).toEqual([
      'valid-name',
    ]);
  });

  it('refuses the name of the plugin', () => {
    write('.claude-plugin/plugin.json', '{ "name": "rede" }');

    expect(brokenRules(writeSkill('skills/write-rede-commit'))).toEqual([
      'no-plugin-name',
    ]);
    expect(brokenRules(writeSkill('skills/write-redesign'))).toEqual([]);
  });

  it.each([
    ['no moment to use it', 'Reviews code.'],
    ['only the moment to use it', 'Use when the user asks for a review.'],
    ['an imperative', 'Review code. Use when the user asks for a review.'],
    ['XML tags', 'Reviews <b>code</b>. Use when the user asks for it.'],
    ['1025 characters', `Reviews. Use when ${'a'.repeat(1007)}`],
    ['nothing', '""'],
  ])('refuses a description with %s', (_, value) => {
    const fields = `name: review-code\ndescription: ${value}`;

    expect(brokenRules(writeSkill('review-code', { fields }))).toEqual([
      'clear-description',
    ]);
  });

  it.each([
    ['an unknown field', 'version: 1'],
    ['a version that is a number', 'metadata:\n  version: 1.0'],
    ['a list of tools', 'allowed-tools: [Read]'],
    ['a long compatibility', `compatibility: ${'a'.repeat(501)}`],
  ])('refuses %s', (_, field) => {
    const fields = `name: review-code\ndescription: ${description}\n${field}`;

    expect(brokenRules(writeSkill('review-code', { fields }))).toEqual([
      'specification',
    ]);
  });

  it.each([
    ['no frontmatter', body],
    ['empty frontmatter', `---\n---\n${body}`],
    ['broken YAML', `---\nname: a: b\n---\n${body}`],
  ])('refuses %s', (_, content) => {
    expect(brokenRules(write('review-code/SKILL.md', content))).toEqual([
      'specification',
    ]);
  });

  it.each([
    ['no title', '1. Read the diff.\n', 'numbered-steps'],
    ['no steps', '# Review\n\nRead it.\n', 'numbered-steps'],
    [
      'steps only in a code block',
      '# Review\n\n```md\n1. Read it.\n```\n',
      'numbered-steps',
    ],
    ['500 lines', body + '\n'.repeat(492), 'short-skill-file'],
  ])('refuses a text with %s', (_, text, rule) => {
    expect(brokenRules(writeSkill('review-code', { text }))).toEqual([rule]);
  });

  it('refuses other files and folders', () => {
    const file = writeSkill('review-code');
    write('review-code/notes.md');
    write('review-code/stuff/doc.md');

    expect(validateSkill(file).map(({ rule }) => rule)).toEqual([
      'standard-folders',
      'standard-folders',
    ]);
  });

  it('refuses a reference without a direct link', () => {
    const file = writeSkill('review-code');
    write('review-code/references/list.md');

    expect(brokenRules(file)).toEqual(['direct-references']);
  });

  it.each([
    ['inline code', 'Write `[list](references/list.md)`.'],
    ['longer inline code', 'Write ``a ` [list](references/list.md)``.'],
    ['inline code on two lines', 'Write `a\n[list](references/list.md)`.'],
    ['a definition without a use', '[list]: references/list.md'],
    [
      'a definition whose label is only the text of another link',
      '[list](https://example.org)\n\n[list]: references/list.md',
    ],
    [
      'a definition that only inline code uses',
      'Write `[list]`.\n\n[list]: references/list.md',
    ],
  ])('refuses a reference with a link only in %s', (_, text) => {
    const file = writeSkill('review-code', { text: `${body}\n${text}\n` });
    write('review-code/references/list.md');

    expect(brokenRules(file)).toEqual(['direct-references']);
  });

  it.each([
    ['a link', 'Read [it](references/list.md).'],
    ['a link with code as its text', 'Read [`list`](references/list.md).'],
    ['a link between inline code', 'Use `a`, [it](references/list.md), `b`.'],
    [
      'a link after a backtick that opens nothing',
      'A ` here.\n\nRead [it](references/list.md).\n\nA ` there.',
    ],
    [
      'a full reference',
      'Read [it][The  List].\n\n[the list]: references/list.md',
    ],
    ['a collapsed reference', 'Read [it][].\n\n[it]: references/list.md'],
    ['a short reference', 'Read [it].\n\n[it]: references/list.md'],
    [
      'a reference with code as its label',
      'Read [`it`].\n\n[`it`]: references/list.md',
    ],
  ])('accepts a reference with %s', (_, text) => {
    const file = writeSkill('review-code', { text: `${body}\n${text}\n` });
    write('review-code/references/list.md');

    expect(brokenRules(file)).toEqual([]);
  });

  it('refuses a file name with the wrong case', () => {
    const file = write(
      'review-code/skill.md',
      `---\nname: review-code\ndescription: ${description}\n---\n${body}`,
    );

    expect(brokenRules(file)).toEqual(['standard-folders']);
  });

  it('refuses a SKILL.md outside the current folder', () => {
    const externalFile = path.join(outside, 'SKILL.md');
    mkdirSync(outside, { recursive: true });
    writeFileSync(
      externalFile,
      `---\nname: outside\ndescription: ${description}\n---\n${body}`,
    );

    expect(() => validateSkill('../outside/SKILL.md')).toThrow(
      'must stay inside',
    );
    expect(() => validateSkill(externalFile)).toThrow('must stay inside');
  });

  it('refuses a symlinked SKILL.md that points outside the current folder', () => {
    const externalFile = path.join(outside, 'SKILL.md');
    const linkFolder = path.join(root, 'review-code');
    mkdirSync(outside, { recursive: true });
    mkdirSync(linkFolder, { recursive: true });
    writeFileSync(
      externalFile,
      `---\nname: review-code\ndescription: ${description}\n---\n${body}`,
    );
    const linkFile = path.join(linkFolder, 'SKILL.md');
    symlinkSync(externalFile, linkFile);

    expect(() => validateSkill(linkFile)).toThrow('must stay inside');
  });

  it('refuses a symlinked plugin manifest that points outside the current folder', () => {
    const externalManifest = path.join(outside, 'plugin.json');
    const pluginFolder = path.join(root, '.claude-plugin');
    mkdirSync(outside, { recursive: true });
    mkdirSync(pluginFolder, { recursive: true });
    writeFileSync(externalManifest, '{ "name": "rede" }');
    symlinkSync(externalManifest, path.join(pluginFolder, 'plugin.json'));

    expect(() => validateSkill(writeSkill('skills/write-rede-commit'))).toThrow(
      'must stay inside',
    );
  });

  it('does not read a plugin manifest above the current folder', () => {
    writeFileSync(
      path.join(realTemporary, 'plugin.json'),
      '{ "name": "rede" }',
    );

    expect(validateSkill(writeSkill('skills/write-rede-commit'))).toEqual([]);
  });
});

describe('runValidateSkills', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it('returns 0 when every skill in skills/ is valid', () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});
    writeSkill('skills/review-code');

    expect(runValidateSkills([])).toBe(0);
    expect(log.mock.calls).toEqual([['Every skill is valid (1).']]);
  });

  it('returns 1, names the rule, and changes nothing', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const file = writeSkill('skills/review');
    const content = readFileSync(file, 'utf8');

    expect(runValidateSkills(['skills/**'])).toBe(1);
    expect(error.mock.calls[0]?.[0]).toContain(
      'skills/review/SKILL.md\n  verb-and-object: ',
    );
    expect(error.mock.calls[1]?.[0]).toContain('1 of 1 skills are not valid.');
    expect(readFileSync(file, 'utf8')).toBe(content);
    expect(readdirSync(path.dirname(file))).toEqual(['SKILL.md']);
  });

  it('warns and returns 0 when a glob matches no skill', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    expect(runValidateSkills(['missing/**'])).toBe(0);
    expect(warn).toHaveBeenCalledWith('Warning: no SKILL.md found.');
  });

  it('skips what --ignore names', () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});
    writeSkill('skills/review-code');
    writeSkill('skills/drafts/review');

    expect(runValidateSkills(['--ignore', 'skills/drafts'])).toBe(0);
    expect(log).toHaveBeenCalledWith('Every skill is valid (1).');
  });

  it('asks to install Git only when it needs it', () => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.stubEnv('PATH', root);
    writeSkill('skills/review-code');

    expect(() => runValidateSkills(['--include-gitignore'])).toThrow(
      'The command "git" is not installed',
    );
    expect(runValidateSkills([])).toBe(0);
  });

  it('refuses --include-gitignore outside a Git repository', () => {
    writeSkill('skills/review-code');

    expect(() => runValidateSkills(['--include-gitignore'])).toThrow(
      '--include-gitignore works only in a Git repository.',
    );
  });

  it('works in a subfolder of a Git repository', () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});
    execFileSync('git', ['init', '--quiet'], { cwd: root });
    writeSkill('packages/pkg-a/skills/review-code');
    process.chdir(path.join(root, 'packages/pkg-a'));

    expect(runValidateSkills([])).toBe(0);
    expect(log).toHaveBeenCalledWith('Every skill is valid (1).');
  });

  it('fails when the default skills folder does not exist', () => {
    expect(() => runValidateSkills([])).toThrow(
      '"skills" is not a file or a folder that exists.',
    );
  });

  it('refuses a location outside the current folder', () => {
    expect(() => runValidateSkills(['..'])).toThrow('must stay inside');
  });

  it('refuses an unknown flag', () => {
    expect(() => runValidateSkills(['--fix'])).toThrow('--fix');
  });

  it('prints the help and validates nothing with --help', () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});

    expect(runValidateSkills(['--help'])).toBe(0);
    expect(log).toHaveBeenCalledWith(
      expect.stringContaining('Usage: rites validate skills'),
    );
  });
});

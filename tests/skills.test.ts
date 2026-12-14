/**
 * @file Tests of the `rites skills` command and its checks: each rule of the
 * Agent Skills specification, the files found from paths, folders and glob
 * patterns, and the output and exit code of the command, in temporary folders.
 */

import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import process from 'node:process';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { main } from '../src/cli.js';
import { runSkills } from '../src/commands/skills.js';
import {
  checkSkillFile,
  checkSkillText,
  collectSkillFiles,
  MAX_SKILL_FILE_BYTES,
  validateSkillText,
} from '../src/skills/validate-skill.js';

/**
 * Builds the text of a `SKILL.md`.
 *
 * @param frontmatter - The lines of the frontmatter.
 * @param body - The Markdown after the frontmatter.
 * @returns The text.
 */
function skill(frontmatter: readonly string[], body = '# Title\n'): string {
  return ['---', ...frontmatter, '---', body].join('\n');
}

/**
 * A valid frontmatter for a skill in the folder `do-thing`.
 */
const VALID: readonly string[] = [
  'name: do-thing',
  'description: Does the thing. Use when the thing must be done.',
];

afterEach(() => {
  vi.restoreAllMocks();
});

/**
 * Lines of text, for the body of a skill.
 *
 * @param count - How many lines.
 * @returns The lines, joined.
 */
function lines(count: number): string {
  return Array.from({ length: count }, () => 'text').join('\n');
}

/**
 * Sorts paths the way `collectSkillFiles` does.
 *
 * @param paths - Absolute paths of skill files.
 * @returns A sorted copy.
 */
function sorted(paths: readonly string[]): string[] {
  return paths.toSorted((a, b) => a.localeCompare(b));
}

/**
 * Writes a file under a folder, with the folders it needs.
 *
 * @param root - The folder.
 * @param relative - The path of the file in the folder.
 * @param content - The text of the file.
 * @returns The absolute path.
 */
async function put(
  root: string,
  relative: string,
  content: string,
): Promise<string> {
  const file = path.join(root, relative);

  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, content);

  return file;
}

describe('validateSkillText', () => {
  it('accepts a valid skill with every optional field', () => {
    expect(
      validateSkillText(
        skill([
          ...VALID,
          'license: MIT',
          'compatibility: Needs Node.js 26',
          'metadata:',
          '  standard: releases',
          'allowed-tools: Bash Read',
        ]),
        'do-thing',
      ),
    ).toEqual([]);
  });

  it('accepts a skill with no body', () => {
    expect(
      validateSkillText('---\nname: do-thing\ndescription: x\n---', 'do-thing'),
    ).toEqual([]);
  });

  it.each([
    ['no frontmatter', '# Title\n', 'missing YAML frontmatter'],
    [
      'an unclosed frontmatter',
      '---\nname: do-thing\n',
      'missing YAML frontmatter',
    ],
    ['invalid YAML', skill(['name: [do-thing']), 'invalid YAML frontmatter'],
    ['a list', skill(['- do-thing']), 'must be a YAML mapping'],
  ])('rejects %s', (_case, content, problem) => {
    expect(validateSkillText(content, 'do-thing')).toEqual([
      expect.stringContaining(problem),
    ]);
  });

  it.each([
    [['description: x'], 'name is required'],
    [['name: ""', 'description: x'], 'name is required'],
    [['name: Do-Thing', 'description: x'], 'lowercase letters and digits'],
    [['name: do--thing', 'description: x'], 'lowercase letters and digits'],
    [['name: -do-thing', 'description: x'], 'lowercase letters and digits'],
    [
      ['name: other', 'description: x'],
      'match the name of its folder (do-thing)',
    ],
    [['name: do-thing'], 'description is required'],
    [['name: do-thing', 'description: "  "'], 'description is required'],
    [
      ['name: do-thing', `description: ${'x'.repeat(1025)}`],
      'at most 1024 characters',
    ],
    [[...VALID, 'license: 3'], 'license must be a string'],
    [[...VALID, 'compatibility: 3'], 'compatibility must be a string'],
    [[...VALID, 'compatibility: ""'], 'compatibility must be 1 to 500'],
    [
      [...VALID, `compatibility: ${'x'.repeat(501)}`],
      'compatibility must be 1 to 500',
    ],
    [[...VALID, 'metadata: [a]'], 'metadata must be a mapping'],
    [
      [...VALID, 'metadata:', '  version: 2'],
      'metadata.version must be a string',
    ],
    [
      [...VALID, 'allowed-tools: [Bash]'],
      'allowed-tools must be a space-separated',
    ],
    [[...VALID, 'author: someone'], 'unknown frontmatter field: author'],
  ])('reports %j', (frontmatter, problem) => {
    expect(validateSkillText(skill(frontmatter), 'do-thing')).toContainEqual(
      expect.stringContaining(problem),
    );
  });

  it('reports a name over 64 characters', () => {
    const name = 'a'.repeat(65);

    expect(
      validateSkillText(skill([`name: ${name}`, 'description: x']), name),
    ).toEqual(['name must be at most 64 characters']);
  });

  it('accepts a body of 500 lines, and reports 501', () => {
    const longest = skill(VALID, lines(500));
    const tooLong = skill(VALID, lines(501));

    expect(validateSkillText(longest, 'do-thing')).toEqual([]);
    expect(validateSkillText(tooLong, 'do-thing')).toEqual([
      'the body must be at most 500 lines',
    ]);
  });

  it('accepts Windows line endings', () => {
    expect(
      validateSkillText(skill(VALID).replaceAll('\n', '\r\n'), 'do-thing'),
    ).toEqual([]);
  });

  it('reports every problem of a skill', () => {
    expect(
      validateSkillText(skill(['name: Bad', 'extra: 1']), 'do-thing'),
    ).toHaveLength(4);
  });
});

describe('checkSkillText', () => {
  it('gives the line of the field of each problem', () => {
    expect(
      checkSkillText(
        skill([
          'description: x',
          'name: Bad',
          'extra: 1',
          'metadata:',
          '  version: 2',
        ]),
        'do-thing',
      ),
    ).toEqual([
      { line: 3, message: expect.stringContaining('lowercase letters') },
      { line: 3, message: expect.stringContaining('name must match') },
      { line: 5, message: 'metadata.version must be a string' },
      { line: 4, message: 'unknown frontmatter field: extra' },
    ]);
  });

  it('reports a missing field at line 1', () => {
    expect(checkSkillText(skill(['name: do-thing']), 'do-thing')).toEqual([
      { line: 1, message: 'description is required and must not be empty' },
    ]);
  });

  it('reports a long body at its first line too many', () => {
    const tooLong = skill(VALID, lines(501));

    expect(checkSkillText(tooLong, 'do-thing')).toEqual([
      { line: 505, message: 'the body must be at most 500 lines' },
    ]);
  });
});

describe('with files', () => {
  let root = '';

  beforeEach(async () => {
    root = await mkdtemp(path.join(tmpdir(), 'rites-skills-'));
  });

  afterEach(async () => {
    await rm(root, { recursive: true, force: true });
  });

  describe('checkSkillFile', () => {
    it('uses the name of the folder of the file', async () => {
      const file = await put(root, 'skills/do-thing/SKILL.md', skill(VALID));

      expect(checkSkillFile(file)).toEqual([]);
    });

    it('refuses a file over the size limit', async () => {
      const file = await put(
        root,
        'skills/do-thing/SKILL.md',
        skill(VALID, 'x'.repeat(MAX_SKILL_FILE_BYTES)),
      );

      expect(checkSkillFile(file)).toEqual([
        {
          file,
          line: 1,
          message: `the file must be at most ${MAX_SKILL_FILE_BYTES} bytes`,
        },
      ]);
    });

    it('reports the frontmatter and the links, sorted by file and line', async () => {
      const file = await put(
        root,
        'skills/do-thing/SKILL.md',
        skill(
          ['name: other', 'description: x'],
          '# Title\n\n[Gone](gone.md)\n',
        ),
      );

      expect(checkSkillFile(file)).toEqual([
        {
          file,
          line: 2,
          message: 'name must match the name of its folder (do-thing)',
        },
        { file, line: 7, message: 'broken link: gone.md' },
      ]);
    });
  });

  describe('collectSkillFiles', () => {
    it('walks folders, without node_modules and .git', async () => {
      const first = await put(root, 'skills/a/SKILL.md', '');
      const second = await put(root, '.claude/skills/b/SKILL.md', '');

      await put(root, 'skills/a/README.md', '');
      await put(root, 'node_modules/pkg/skills/c/SKILL.md', '');
      await put(root, '.git/d/SKILL.md', '');

      expect(collectSkillFiles(['.'], root)).toEqual(sorted([second, first]));
    });

    it('takes a file whatever its name, and drops duplicates', async () => {
      const file = await put(root, 'notes/other.md', '');
      const skillFile = await put(root, 'skills/a/SKILL.md', '');

      expect(
        collectSkillFiles(
          ['notes/other.md', 'skills', 'skills/a/SKILL.md'],
          root,
        ),
      ).toEqual(sorted([file, skillFile]));
    });

    it('expands glob patterns', async () => {
      const first = await put(root, 'skills/a/SKILL.md', '');

      await put(root, 'skills/b/SKILL.md', '');

      expect(collectSkillFiles(['skills/a*'], root)).toEqual([first]);
    });

    it('uses a path that exists as it is, even with glob characters', async () => {
      const file = await put(root, 'skills/[a]/SKILL.md', '');

      await put(root, 'skills/a/SKILL.md', '');

      expect(collectSkillFiles(['skills/[a]'], root)).toEqual([file]);
    });

    it('throws when a path matches nothing', () => {
      expect(() => collectSkillFiles(['missing/*'], root)).toThrow(
        'Not found: missing/*',
      );
    });
  });

  describe('runSkills', () => {
    beforeEach(() => {
      vi.spyOn(process, 'cwd').mockReturnValue(root);
    });

    it('prints its help with --help', async () => {
      const log = vi.spyOn(console, 'log').mockImplementation(() => {});

      expect(await runSkills(['--help'])).toBe(0);
      expect(log.mock.calls[0]?.[0]).toContain(
        'Usage: rites skills --validate',
      );
    });

    it('asks what to do without --validate', async () => {
      const error = vi.spyOn(console, 'error').mockImplementation(() => {});

      expect(await runSkills([])).toBe(1);
      expect(error.mock.calls[0]?.[0]).toContain('name one thing to do');
    });

    it('rejects an unknown option', async () => {
      await expect(runSkills(['--validate', '--fix'])).rejects.toThrow(
        /Unknown option/u,
      );
    });

    it('prints each valid skill, and exits with 0', async () => {
      const log = vi.spyOn(console, 'log').mockImplementation(() => {});

      await put(root, 'skills/do-thing/SKILL.md', skill(VALID));

      expect(await runSkills(['--validate'])).toBe(0);
      expect(log.mock.calls.map(([line]) => line)).toEqual([
        `OK ${path.join('skills', 'do-thing', 'SKILL.md')}`,
      ]);
    });

    it('reports the invalid skills, and exits with 1', async () => {
      vi.spyOn(console, 'log').mockImplementation(() => {});
      const error = vi.spyOn(console, 'error').mockImplementation(() => {});

      await put(root, 'skills/do-thing/SKILL.md', skill(VALID));
      await put(root, 'skills/other/SKILL.md', skill(VALID));

      expect(await runSkills(['--validate', 'skills'])).toBe(1);
      expect(error.mock.calls.map(([line]) => line)).toEqual([
        `${path.join('skills', 'other', 'SKILL.md')}:2 name must match the name of its folder (other)`,
        '\nrites skills: 1 problems, in 1 of 2 skills.',
      ]);
    });

    it('skips the files that match --ignore-pattern', async () => {
      vi.spyOn(console, 'log').mockImplementation(() => {});

      await put(root, 'skills/do-thing/SKILL.md', skill(VALID));
      await put(root, 'fixtures/broken/SKILL.md', '');

      expect(
        await runSkills(['--validate', '--ignore-pattern', 'fixtures']),
      ).toBe(0);
    });

    it('checks the Famiglio rules with --standards, and the required values', async () => {
      vi.spyOn(console, 'log').mockImplementation(() => {});
      const error = vi.spyOn(console, 'error').mockImplementation(() => {});

      await put(
        root,
        'standards/releases.md',
        '---\nprefix: RL\nskills: [do-thing, gone]\n---\n## Requirements\n\n- **RL-1** (must) Release.\n',
      );
      await put(
        root,
        'skills/do-thing/SKILL.md',
        skill(
          [...VALID, 'metadata:', '  standard: releases'],
          '# Do Thing\n\n[Guide](references/guide.md)\n\n## Steps\n\n## References\n',
        ),
      );
      await put(root, 'skills/do-thing/references/guide.md', 'See RL-7.\n');

      expect(
        await runSkills([
          '--validate',
          'skills',
          '--standards',
          'standards',
          '--license',
          'MIT',
        ]),
      ).toBe(1);
      expect(error.mock.calls.map(([line]) => line)).toEqual([
        [
          `${path.join('skills', 'do-thing', 'references', 'guide.md')}:1 RL-7 does not exist in the releases standard`,
          `${path.join('skills', 'do-thing', 'SKILL.md')}:1 license must be "MIT"`,
          `${path.join('skills', 'do-thing', 'SKILL.md')}:7 missing the requirement block of the releases standard. Run \`rites skills --sync --standards standards\`.`,
        ].join('\n'),
        `${path.join('standards', 'releases.md')}:1 the skill "gone" does not exist`,
        '\nrites skills: 4 problems, in 1 of 1 skills and in the standards.',
      ]);
    });

    it.each([
      [['--validate', '--sync'], 'name one thing to do'],
      [['--sync'], 'name the standards folder with --standards'],
    ])('exits with 1 for %j', async (args, message) => {
      const error = vi.spyOn(console, 'error').mockImplementation(() => {});

      expect(await runSkills(args)).toBe(1);
      expect(error.mock.calls[0]?.[0]).toContain(message);
    });

    it('writes the requirement blocks with --sync, and only those', async () => {
      const log = vi.spyOn(console, 'log').mockImplementation(() => {});
      const standard =
        '---\nprefix: RL\nskills: [do-thing]\n---\n## Requirements\n\n- **RL-1** (must) Release.\n';
      const before = skill(
        [...VALID, 'metadata:', '  standard: releases'],
        '# Do Thing\n\n## Steps\n',
      );

      await put(root, 'standards/releases.md', standard);
      const file = await put(root, 'skills/do-thing/SKILL.md', before);
      await put(root, 'skills/other/SKILL.md', skill(VALID));

      expect(
        await runSkills(['--sync', 'skills', '--standards', 'standards']),
      ).toBe(0);
      expect(log.mock.calls.map(([line]) => line)).toEqual([
        `Updated ${path.join('skills', 'do-thing', 'SKILL.md')}`,
        'Synced the requirement blocks: 1 of 2 skills changed.',
      ]);
      expect(await readFile(file, 'utf8')).toContain(
        '- **RL-1** (must) Release.',
      );

      log.mockClear();

      expect(
        await runSkills(['--sync', 'skills', '--standards', 'standards']),
      ).toBe(0);
      expect(log.mock.calls.map(([line]) => line)).toEqual([
        'Synced the requirement blocks: 0 of 2 skills changed.',
      ]);
    });

    it('stops when the standards folder does not exist', async () => {
      await put(root, 'skills/do-thing/SKILL.md', skill(VALID));

      await expect(
        runSkills(['--validate', '--standards', 'missing']),
      ).rejects.toThrow('does not exist');
    });

    it('exits with 1 when no SKILL.md is found', async () => {
      const error = vi.spyOn(console, 'error').mockImplementation(() => {});

      await put(root, 'README.md', '');

      expect(await runSkills(['--validate'])).toBe(1);
      expect(error.mock.calls[0]?.[0]).toBe(
        'rites skills: no SKILL.md found in ..',
      );
    });

    it('is a command of rites', async () => {
      const log = vi.spyOn(console, 'log').mockImplementation(() => {});

      expect(await main(['skills', '--help'])).toBe(0);
      expect(log.mock.calls.at(-1)?.[0]).toContain('Usage: rites skills');
    });
  });
});

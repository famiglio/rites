/**
 * @file Tests of the Famiglio rules of `rites skills --standards`: reading
 * the standards, the sections and description of a skill, its link with its
 * standard, the requirement block, the cited IDs, and the required license
 * and author, in a temporary folder of standards and skills.
 */

import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import type { Standards } from '../src/skills/famiglio-rules.js';
import {
  checkCitedIds,
  checkFamiglioRules,
  checkRequiredValues,
  checkStandardSkills,
  findRequirementBlock,
  oneLine,
  readStandards,
  requirementBlock,
  syncRequirementBlock,
} from '../src/skills/famiglio-rules.js';
import { splitMarkdown } from '../src/skills/markdown.js';

/**
 * The releases standard of the fixtures, with two requirements.
 */
const RELEASES = [
  '---',
  'id: releases',
  'prefix: RL',
  'skills: [publish-package]',
  '---',
  '',
  '# Releases',
  '',
  '## Requirements',
  '',
  '- **RL-1** (must) Release a fix as',
  '  `patch`, as [SemVer](https://semver.org) says.',
  '- **RL-2** (must not) Publish by hand.',
  '',
  'Not a requirement.',
  '',
  '## Examples',
  '',
  '- **RL-9** (must) Not in the Requirements section.',
].join('\n');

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

/**
 * Builds a `SKILL.md` that follows every Famiglio rule, with the requirement
 * block of the releases standard.
 *
 * @param standards - The standards, for the requirement block.
 * @param changes - Replacements to break one rule.
 * @returns The Markdown of the skill.
 */
function skillText(
  standards: Readonly<Standards>,
  changes: Readonly<Record<string, string>> = {},
): string {
  const releases = standards.byId.get('releases');

  if (releases === undefined) {
    throw new Error('The fixtures need the releases standard.');
  }

  let text = [
    '---',
    'name: publish-package',
    'description: Publishes a package. Use when the user asks to publish.',
    'license: MIT',
    'metadata:',
    '  author: famiglio',
    '  standard: releases',
    '---',
    '',
    '# Publish Package',
    '',
    'Publish from CI (RL-2).',
    '',
    ...requirementBlock(releases),
    '',
    '## Steps',
    '',
    '1. **Check** the package.',
  ].join('\n');

  for (const [from, to] of Object.entries(changes)) {
    text = text.replace(from, () => to);
  }

  return text;
}

/**
 * Writes a skill, syncs it, and checks the result against the rules.
 *
 * @param root - The temporary folder.
 * @param standards - The standards of the fixtures.
 * @param text - The text of the \`SKILL.md\` before the sync.
 * @returns The new text, or \`undefined\` when it does not change.
 */
async function sync(
  root: string,
  standards: Readonly<Standards>,
  text: string,
): Promise<string | undefined> {
  const file = await put(root, 'skills/publish-package/SKILL.md', text);
  const synced = syncRequirementBlock(file, standards);

  if (synced !== undefined) {
    expect(checkFamiglioRules(file, splitMarkdown(synced), standards)).toEqual(
      [],
    );
  }

  return synced;
}

describe('oneLine', () => {
  it('keeps the text of links, and puts the text on one line', () => {
    expect(oneLine('- **A-1** (must)  see\n  [the guide](x.md).')).toBe(
      '- **A-1** (must) see the guide.',
    );
  });
});

describe('the Famiglio rules', () => {
  let root = '';
  let standards: Standards;

  beforeEach(async () => {
    root = await mkdtemp(path.join(tmpdir(), 'rites-famiglio-rules-'));
    await put(root, 'standards/releases.md', RELEASES);
    await put(root, 'standards/README.md', '# Not a standard\n');
    await put(root, 'standards/naming.md', '---\nprefix: lower\n---\n');
    standards = readStandards(path.join(root, 'standards'));
  });

  afterEach(async () => {
    await rm(root, { recursive: true, force: true });
  });

  /**
   * Writes a skill and checks it against the rules.
   *
   * @param text - The text of the `SKILL.md`.
   * @returns The messages of the problems.
   */
  async function rules(text: string): Promise<string[]> {
    const file = await put(root, 'skills/publish-package/SKILL.md', text);

    return checkFamiglioRules(file, splitMarkdown(text), standards).map(
      ({ message }) => message,
    );
  }

  describe('readStandards', () => {
    it('reads the requirements, the prefix and the skills', () => {
      const releases = standards.byId.get('releases');

      expect(new Set(standards.byId.keys())).toEqual(
        new Set(['naming', 'releases']),
      );
      expect(new Set(standards.byPrefix.keys())).toEqual(new Set(['RL']));
      expect(releases?.skills).toEqual(['publish-package']);
      expect([...(releases?.requirementIds ?? [])]).toEqual(['RL-1', 'RL-2']);
      expect(releases?.requirements).toEqual([
        '- **RL-1** (must) Release a fix as `patch`, as SemVer says.',
        '- **RL-2** (must not) Publish by hand.',
      ]);
    });

    it('throws when the folder does not exist', () => {
      expect(() => readStandards(path.join(root, 'missing'))).toThrow(
        'does not exist',
      );
    });
  });

  it('accepts a skill that follows every rule', async () => {
    expect(await rules(skillText(standards))).toEqual([]);
  });

  it.each([
    [
      'a description without "Use when"',
      { 'Use when': 'Load when' },
      'description must say "Use when …"',
    ],
    [
      'no "#" title',
      { '# Publish Package': 'Publish Package' },
      'missing the "#" title',
    ],
    [
      'no "## Steps"',
      { '## Steps': '## How' },
      'missing the "## Steps" section',
    ],
    [
      'no metadata.standard',
      { '  standard: releases': '  standard: Releases!' },
      'metadata.standard must name the source standard',
    ],
    [
      'an unknown standard',
      { '  standard: releases': '  standard: ghosts' },
      'the standard "ghosts" does not exist',
    ],
    [
      'no requirement block',
      { '<!-- famiglio:requirements:end -->': '' },
      'missing the requirement block of the releases standard',
    ],
    [
      'a changed requirement',
      { 'Publish by hand.': 'Publish by hand, sometimes.' },
      'the requirement block differs from the releases standard',
    ],
    [
      'the block of another standard',
      { 'requirements:start releases': 'requirements:start naming' },
      'the requirement block differs from the releases standard',
    ],
    [
      'a cited ID that does not exist',
      { '(RL-2)': '(RL-99)' },
      'RL-99 does not exist in the releases standard',
    ],
  ])('reports %s', async (_case, changes, message) => {
    expect(await rules(skillText(standards, changes))).toContainEqual(
      expect.stringContaining(message),
    );
  });

  it('ignores the IDs of unknown prefixes, and the IDs in code blocks', async () => {
    const text = skillText(standards, {
      '(RL-2)': '(XY-1, ISO-8601)\n\n```text\nRL-99\n```',
    });

    expect(await rules(text)).toEqual([]);
  });

  it('asks for "## References" when the skill has a references/ folder', async () => {
    await put(root, 'skills/publish-package/references/npm.md', '');

    expect(await rules(skillText(standards))).toEqual([
      expect.stringContaining('missing the "## References" section'),
    ]);
  });

  it('reports, in the standard, a skill that it does not list', async () => {
    const problems = checkFamiglioRules(
      await put(root, 'skills/other/SKILL.md', ''),
      splitMarkdown(
        skillText(standards, { 'name: publish-package': 'name: other' }),
      ),
      standards,
    );

    expect(problems).toContainEqual({
      file: path.join(root, 'standards/releases.md'),
      line: 1,
      message: '"skills" must list "other", which names this standard (DOC-5)',
    });
  });

  it('finds the requirement block, and none without its end marker', () => {
    const text = skillText(standards);
    const block = findRequirementBlock(splitMarkdown(text));

    expect(block).toMatchObject({ id: 'releases', start: 13 });
    const withoutEnd = text.replace('<!-- famiglio:requirements:end -->', '');

    expect(findRequirementBlock(splitMarkdown(withoutEnd))).toBeUndefined();
  });

  describe('syncRequirementBlock', () => {
    it('leaves an up-to-date skill alone', async () => {
      expect(await sync(root, standards, skillText(standards))).toBeUndefined();
    });

    it('leaves alone a skill that names no standard of the folder', async () => {
      const text = skillText(standards, {
        '  standard: releases': '  standard: ghosts',
        'Publish by hand.': 'Changed.',
      });

      expect(await sync(root, standards, text)).toBeUndefined();
    });

    it('replaces a block that differs, and keeps its comment', async () => {
      const text = skillText(standards, {
        'Publish by hand.': 'Publish by hand, sometimes.',
        'by `rites skills --sync`': 'by `pnpm sync:skills`',
      });

      expect(await sync(root, standards, text)).toBe(
        skillText(standards, {
          'by `rites skills --sync`': 'by `pnpm sync:skills`',
        }),
      );
    });

    it('adds a missing block before the first "##" heading', async () => {
      const releases = standards.byId.get('releases');
      const text = [
        '---',
        'name: publish-package',
        'metadata:',
        '  standard: releases',
        '---',
        '# Title',
        '',
        '## Steps',
      ].join('\n');

      expect(await sync(root, standards, text)).toBe(
        [
          ...text.split('\n').slice(0, 7),
          ...requirementBlock(
            releases ?? standards.byId.values().next().value!,
          ),
          '',
          '## Steps',
        ].join('\n'),
      );
    });

    it('keeps Windows line endings', async () => {
      const text = skillText(standards, { 'Publish by hand.': 'Changed.' });
      const synced = await sync(root, standards, text.replaceAll('\n', '\r\n'));

      expect(synced).toBe(skillText(standards).replaceAll('\n', '\r\n'));
    });

    it('stops at a start marker without its end marker', async () => {
      const file = await put(
        root,
        'skills/publish-package/SKILL.md',
        skillText(standards, { '<!-- famiglio:requirements:end -->': '' }),
      );

      expect(() => syncRequirementBlock(file, standards)).toThrow(
        'without its end marker',
      );
    });
  });

  describe('checkStandardSkills', () => {
    it('reports a listed skill that does not exist', async () => {
      const file = await put(root, 'skills/other/SKILL.md', '');

      expect(checkStandardSkills(standards, [file])).toEqual([
        {
          file: path.join(root, 'standards/releases.md'),
          line: 1,
          message: 'the skill "publish-package" does not exist',
        },
      ]);
    });

    it('finds a listed skill next to the checked ones', async () => {
      const checkedSkill = await put(root, 'skills/other/SKILL.md', '');

      await put(root, 'skills/publish-package/SKILL.md', skillText(standards));

      expect(checkStandardSkills(standards, [checkedSkill])).toEqual([]);
    });

    it('reports a listed skill that names another standard', async () => {
      const file = await put(
        root,
        'skills/publish-package/SKILL.md',
        skillText(standards, { '  standard: releases': '  standard: naming' }),
      );

      expect(checkStandardSkills(standards, [file])).toEqual([
        expect.objectContaining({
          message: 'the skill "publish-package" names the standard "naming"',
        }),
      ]);
    });
  });

  describe('checkCitedIds', () => {
    it('checks the IDs in inline code too', () => {
      const markdown = splitMarkdown('See `RL-1` and `RL-7`.');

      expect(checkCitedIds('/x.md', markdown, standards)).toEqual([
        {
          file: '/x.md',
          line: 1,
          message: 'RL-7 does not exist in the releases standard',
        },
      ]);
    });
  });
});

describe('checkRequiredValues', () => {
  const markdown = splitMarkdown(
    [
      '---',
      'name: a',
      'license: ISC',
      'metadata:',
      '  author: someone',
      '---',
    ].join('\n'),
  );

  it('accepts what is not required', () => {
    expect(checkRequiredValues('/a/SKILL.md', markdown, {})).toEqual([]);
  });

  it('reports a different license and author at their lines', () => {
    expect(
      checkRequiredValues('/a/SKILL.md', markdown, {
        license: 'MIT',
        author: 'famiglio',
      }),
    ).toEqual([
      { file: '/a/SKILL.md', line: 3, message: 'license must be "MIT"' },
      {
        file: '/a/SKILL.md',
        line: 5,
        message: 'metadata.author must be "famiglio"',
      },
    ]);
  });
});

/**
 * @file Tests of the link checks of `rites skills`: broken relative links,
 * the links that are not checked, the Markdown files linked one level deep,
 * templates, and the reference files, in a temporary folder.
 */

import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import type { FileProblem } from '../src/skills/check-links.js';
import {
  checkSkillLinks,
  MAX_LINKED_FILE_BYTES,
} from '../src/skills/check-links.js';
import { splitMarkdown } from '../src/skills/markdown.js';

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
 * Writes a `SKILL.md` in `skills/a/` and checks its links.
 *
 * @param root - The temporary folder.
 * @param body - The lines of the body, after a short frontmatter.
 * @param checked - The files already checked.
 * @returns The problems.
 */
async function check(
  root: string,
  body: readonly string[],
  checked: Set<string> = new Set(),
): Promise<FileProblem[]> {
  const content = ['---', 'name: a', '---', ...body].join('\n');
  const file = await put(root, 'skills/a/SKILL.md', content);

  return checkSkillLinks(file, splitMarkdown(content), checked);
}

describe('checkSkillLinks', () => {
  let root = '';

  beforeEach(async () => {
    root = await mkdtemp(path.join(tmpdir(), 'rites-check-links-'));
  });

  afterEach(async () => {
    await rm(root, { recursive: true, force: true });
  });

  it('reports a broken relative link at its line', async () => {
    const problems = await check(root, ['# Title', '', 'See [x](gone.md).']);

    expect(problems).toEqual([
      {
        file: path.join(root, 'skills/a/SKILL.md'),
        line: 6,
        message: 'broken link: gone.md',
      },
    ]);
  });

  it('accepts links to files and folders that exist, with anchors', async () => {
    await put(root, 'skills/a/references/topic.md', '# Topic\n');
    await put(root, 'skills/a/assets/logo.png', '');

    expect(
      await check(root, [
        '[Topic](references/topic.md#part) and [it](./references/topic.md?x=1)',
        '![Logo](assets/logo.png) and [the folder](assets/) and [up](..)',
      ]),
    ).toEqual([]);
  });

  it.each([
    ['a URL', '[x](https://example.com/gone.md)'],
    ['another scheme', '[x](mailto:me@example.com) [y](vscode:open)'],
    ['an anchor', '[x](#section)'],
    ['an absolute path', '[x](/gone.md)'],
    ['inline code', '`[x](gone.md)`'],
  ])('does not check %s', async (_case, line) => {
    expect(await check(root, [line])).toEqual([]);
  });

  it('does not check the links in code blocks', async () => {
    expect(await check(root, ['```md', '[x](gone.md)', '```'])).toEqual([]);
  });

  it('decodes percent-escapes, and keeps a stray percent sign', async () => {
    await put(root, 'skills/a/my file.md', '');
    await put(root, 'skills/a/100%.md', '');

    expect(
      await check(root, ['[a](my%20file.md) [b](100%.md) [c](gone%20file.md)']),
    ).toEqual([
      expect.objectContaining({ message: 'broken link: gone file.md' }),
    ]);
  });

  it('checks the Markdown files that SKILL.md links, one level deep', async () => {
    const reference = await put(
      root,
      'skills/a/docs/topic.md',
      ['# Topic', '', '[Deeper](deeper.md)', '[Gone](gone.md)'].join('\n'),
    );

    await put(root, 'skills/a/docs/deeper.md', '[Not checked](nope.md)');

    expect(await check(root, ['[Topic](docs/topic.md)'])).toEqual([
      { file: reference, line: 4, message: 'broken link: gone.md' },
    ]);
  });

  it('checks a linked file once for all the skills', async () => {
    await put(root, 'shared.md', '[Gone](gone.md)');

    const checked = new Set<string>();

    expect(
      await check(root, ['[Shared](../../shared.md)'], checked),
    ).toHaveLength(1);
    expect(await check(root, ['[Shared](../../shared.md)'], checked)).toEqual(
      [],
    );
  });

  it('does not check the links of templates', async () => {
    await put(root, 'skills/a/assets/adr.template.md', '[Next](NNNN-title.md)');
    await put(
      root,
      'skills/a/references/template.md',
      '[Topic](references/topic.md)',
    );

    expect(
      await check(root, [
        '[ADR](assets/adr.template.md) and [the template](references/template.md)',
      ]),
    ).toEqual([]);
  });

  it('refuses to read a linked file over the size limit', async () => {
    const big = await put(
      root,
      'skills/a/big.md',
      'x'.repeat(MAX_LINKED_FILE_BYTES + 1),
    );

    expect(await check(root, ['[Big](big.md)'])).toEqual([
      {
        file: big,
        line: 1,
        message: `the file must be at most ${MAX_LINKED_FILE_BYTES} bytes to check its links`,
      },
    ]);
  });

  it('reports each reference file that SKILL.md does not link', async () => {
    await put(root, 'skills/a/references/linked.md', '');
    await put(root, 'skills/a/references/lost.md', '');

    expect(await check(root, ['Read [it](references/linked.md).'])).toEqual([
      expect.objectContaining({
        line: 1,
        message: 'references/lost.md is not linked from SKILL.md',
      }),
    ]);
  });

  it('accepts a reference named in text, such as a table', async () => {
    await put(root, 'skills/a/references/topic.md', '');

    expect(await check(root, ['| `references/topic.md` | Topic |'])).toEqual(
      [],
    );
  });
});

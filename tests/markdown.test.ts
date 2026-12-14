/**
 * @file Tests of the Markdown helpers of `rites skills`: the frontmatter, and
 * the prose lines outside code blocks and code spans.
 */

import { describe, expect, it } from 'vitest';

import { proseLines, splitMarkdown } from '../src/skills/markdown.js';

describe('splitMarkdown', () => {
  it('finds the frontmatter and where the body starts', () => {
    expect(splitMarkdown('---\nname: a\n---\n# Title\n')).toEqual({
      lines: ['---', 'name: a', '---', '# Title', ''],
      frontmatter: 'name: a',
      bodyStart: 3,
    });
  });

  it('removes the carriage returns of Windows line endings', () => {
    expect(splitMarkdown('---\r\nname: a\r\n---\r\n').frontmatter).toBe(
      'name: a',
    );
  });

  it.each([
    ['no frontmatter', '# Title\n'],
    ['an unclosed frontmatter', '---\nname: a\n'],
    ['a frontmatter that does not start the file', '\n---\nname: a\n---\n'],
  ])('has no frontmatter with %s', (_case, content) => {
    expect(splitMarkdown(content)).toMatchObject({
      frontmatter: undefined,
      bodyStart: 0,
    });
  });
});

describe('proseLines', () => {
  it('skips the frontmatter and the fenced code blocks', () => {
    const markdown = splitMarkdown(
      [
        '---',
        'name: a',
        '---',
        'before',
        '```sh',
        'code',
        '```',
        '~~~',
        'more code',
        '~~~',
        'after',
      ].join('\n'),
    );

    expect(proseLines(markdown)).toEqual([
      [3, 'before'],
      [10, 'after'],
    ]);
  });

  it('closes a fence only with a marker at least as long', () => {
    const markdown = splitMarkdown(
      ['````md', '```', 'inside', '````', 'after'].join('\n'),
    );

    expect(proseLines(markdown)).toEqual([[4, 'after']]);
  });

  it('blanks out the inline code spans', () => {
    expect(
      proseLines(splitMarkdown('See `[a](b.md)` and ``x `y` z`` here')),
    ).toEqual([[0, 'See  and  here']]);
  });
});

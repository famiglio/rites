/**
 * @file Splits a Markdown file into its YAML frontmatter and its body, and
 * lists the lines of the body that are prose: outside fenced code blocks.
 * Pure functions; reads and writes nothing.
 */

/**
 * A Markdown file, split into lines.
 */
export interface MarkdownLines {
  /**
   * Each line, without its line break.
   */
  lines: string[];
  /**
   * The text between the two `---` lines, or `undefined` when the file has
   * no closed frontmatter.
   */
  frontmatter: string | undefined;
  /**
   * The index of the first line after the frontmatter, or 0 without one.
   */
  bodyStart: number;
}

/**
 * The opening of a fenced code block: three or more backticks or tildes.
 */
const FENCE = /^\s*(?<marker>`{3,}|~{3,})/u;

/**
 * An inline code span, whose text is not Markdown: a run of backticks, then
 * text, then a run of the same length, which may hold shorter runs.
 */
const CODE_SPAN = /(?<!`)(?<ticks>`+)(?!`)[\s\S]*?(?<!`)\k<ticks>(?!`)/gu;

/**
 * Splits a Markdown file into lines, and finds its frontmatter.
 *
 * @param content - The text of the file.
 * @returns The lines, the frontmatter and where the body starts.
 */
export function splitMarkdown(content: string): MarkdownLines {
  const lines = content.split('\n').map((line) => line.replace(/\r$/u, ''));
  const end = lines[0] === '---' ? lines.indexOf('---', 1) : -1;

  return end === -1
    ? { lines, frontmatter: undefined, bodyStart: 0 }
    : {
        lines,
        frontmatter: lines.slice(1, end).join('\n'),
        bodyStart: end + 1,
      };
}

/**
 * Lists the lines of the body outside fenced code blocks, with their inline
 * code spans blanked out, unless `shouldKeepCodeSpans` is set.
 *
 * @param markdown - The split file.
 * @param shouldKeepCodeSpans - Whether to keep the inline code spans.
 * @returns The zero-based index and the text of each prose line.
 */
export function proseLines(
  markdown: Readonly<MarkdownLines>,
  shouldKeepCodeSpans = false,
): [index: number, text: string][] {
  const result: [number, string][] = [];
  let fence: string | undefined;

  for (const [offset, text] of markdown.lines
    .slice(markdown.bodyStart)
    .entries()) {
    const marker = FENCE.exec(text)?.groups?.['marker'];

    if (marker === undefined) {
      if (fence === undefined) {
        result.push([
          markdown.bodyStart + offset,
          shouldKeepCodeSpans ? text : text.replaceAll(CODE_SPAN, ''),
        ]);
      }
    } else if (fence === undefined) {
      fence = marker;
    } else if (marker.startsWith(fence)) {
      fence = undefined;
    }
  }

  return result;
}

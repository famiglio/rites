/**
 * @file Checks the links of a skill: each relative link in its `SKILL.md`,
 * and in the Markdown files that it links directly, points to a file that exists, and each
 * file in its `references/` folder is linked from `SKILL.md`. The links of
 * a template, a file named `*template*.md`, are not checked: they point to
 * where the template is copied. Reads files; writes nothing.
 */

import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';

import type { MarkdownLines } from './markdown.js';
import { proseLines, splitMarkdown } from './markdown.js';

/**
 * A problem in a file, at a line.
 */
export interface FileProblem {
  /**
   * The absolute path of the file.
   */
  file: string;
  /**
   * The one-based line of the problem.
   */
  line: number;
  /**
   * What is wrong.
   */
  message: string;
}

/**
 * The largest Markdown file whose links are checked, in bytes (IV-4).
 */
export const MAX_LINKED_FILE_BYTES: number = 1024 * 1024;

/**
 * The target of a Markdown link or image that is not a URL, an e-mail
 * address or an anchor in the same file.
 */
const RELATIVE_LINK = /\]\((?![a-z][\d+.a-z-]*:|#)(?<target>[^\s)]+)/giu;

/**
 * The folder of the reference files of a skill.
 */
const REFERENCES_FOLDER = 'references';

/**
 * A template, whose links point to where it is copied.
 */
const TEMPLATE_FILE = /template[^/\\]*\.md$/iu;

/**
 * Reads the path of a link target: without its anchor and query, with its
 * percent-escapes decoded.
 *
 * @param target - The target, as written in the link.
 * @returns The path, which may be empty for a link to an anchor.
 */
function targetPath(target: string): string {
  const [withoutAnchor = ''] = target.split(/[#?]/u, 1);

  try {
    return decodeURIComponent(withoutAnchor);
  } catch (error: unknown) {
    // A stray "%" is part of the name: check the path as it is written.
    if (error instanceof URIError) {
      return withoutAnchor;
    }

    throw error;
  }
}

/**
 * Checks the relative links of one Markdown file.
 *
 * @param file - The absolute path of the file.
 * @param markdown - The split file.
 * @returns The problems, and the Markdown files that the links point to.
 */
function checkFileLinks(
  file: string,
  markdown: Readonly<MarkdownLines>,
): { problems: FileProblem[]; linked: string[] } {
  const problems: FileProblem[] = [];
  const linked: string[] = [];
  const folder = path.dirname(file);

  for (const [index, text] of proseLines(markdown)) {
    for (const match of text.matchAll(RELATIVE_LINK)) {
      const target = targetPath(match.groups?.['target'] ?? '');

      // An empty path links an anchor; an absolute path depends on the host.
      if (target === '' || target.startsWith('/')) {
        continue;
      }

      const resolved = path.resolve(folder, target);

      if (!existsSync(resolved)) {
        problems.push({
          file,
          line: index + 1,
          message: `broken link: ${target}`,
        });
      } else if (
        resolved.toLowerCase().endsWith('.md') &&
        statSync(resolved).isFile()
      ) {
        linked.push(resolved);
      }
    }
  }

  return { problems, linked };
}

/**
 * Lists the Markdown files that exist and that a file links directly.
 *
 * @param file - The absolute path of the file.
 * @param markdown - The split file.
 * @returns The absolute paths, without duplicates.
 */
export function linkedMarkdownFiles(
  file: string,
  markdown: Readonly<MarkdownLines>,
): string[] {
  return [...new Set(checkFileLinks(file, markdown).linked)];
}

/**
 * Checks that each file in the `references/` folder of a skill is linked
 * from its `SKILL.md`.
 *
 * @param skillFile - The absolute path of the `SKILL.md`.
 * @param markdown - The split `SKILL.md`.
 * @returns The problems.
 */
function checkReferences(
  skillFile: string,
  markdown: Readonly<MarkdownLines>,
): FileProblem[] {
  const folder = path.join(path.dirname(skillFile), REFERENCES_FOLDER);

  if (!existsSync(folder) || !statSync(folder).isDirectory()) {
    return [];
  }

  const text = markdown.lines.join('\n');
  const entries = readdirSync(folder).toSorted((a, b) => a.localeCompare(b));

  return entries
    .filter((entry) => !text.includes(`${REFERENCES_FOLDER}/${entry}`))
    .map((entry) => ({
      file: skillFile,
      line: 1,
      message: `${REFERENCES_FOLDER}/${entry} is not linked from SKILL.md`,
    }));
}

/**
 * Checks the links and the references of a skill, and the links of the
 * Markdown files that its `SKILL.md` links, one level deep. Each linked file
 * is checked once for all the skills that share `checked`.
 *
 * @param skillFile - The absolute path of the `SKILL.md`.
 * @param markdown - The split `SKILL.md`.
 * @param checked - The Markdown files already checked, which it adds to.
 * @returns The problems, in the `SKILL.md` and in the files it links.
 */
export function checkSkillLinks(
  skillFile: string,
  markdown: Readonly<MarkdownLines>,
  checked: Set<string>,
): FileProblem[] {
  checked.add(skillFile);

  const own = checkFileLinks(skillFile, markdown);
  const problems = [...own.problems, ...checkReferences(skillFile, markdown)];
  const linked = new Set(own.linked);

  for (const next of linked) {
    if (checked.has(next) || TEMPLATE_FILE.test(next)) {
      continue;
    }

    checked.add(next);

    if (statSync(next).size > MAX_LINKED_FILE_BYTES) {
      problems.push({
        file: next,
        line: 1,
        message: `the file must be at most ${MAX_LINKED_FILE_BYTES} bytes to check its links`,
      });
    } else {
      const content = readFileSync(next, 'utf8');

      problems.push(...checkFileLinks(next, splitMarkdown(content)).problems);
    }
  }

  return problems;
}

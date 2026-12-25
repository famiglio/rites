/**
 * @file Finds the links of a skill.
 */

import path from 'node:path';

import { toLabel } from './to-label.js';

/**
 * Lists where the links of a text lead.
 *
 * @param prose - The text, without its code blocks.
 * @returns The paths and the URLs, without their anchors. A definition such as
 * `[list]: references/list.md` counts only when a link uses it.
 */
export function listLinks(prose: string): Set<string> {
  // 1. Take the definitions out of the text, and remember where they lead.
  const definitions = new Map<string, string>();
  const text = prose
    // Inline code has no links. It keeps its words, because it can be a label.
    .replaceAll(
      /(?<![\\`])(?<ticks>`+)(?!`)(?:(?!\n[\t ]*\n)[\s\S])*?(?<!`)\k<ticks>(?!`)/gu,
      (code) => code.replaceAll(/[[\]]/gu, ''),
    )
    .replaceAll(
      /^\[(?<label>[^\]]+)\]:\s*<?(?<target>[^\s#>]+).*$/gmu,
      (_, label: string, target: string) => {
        definitions.set(toLabel(label), target);
        return '';
      },
    );

  // 2. Collect the links with their target, such as `[text](target)`.
  const targets = Array.from(
    text.matchAll(/\]\(\s*<?(?<target>[^\s#)>]+)/gu),
    ({ groups }) => groups?.['target'] ?? '',
  );
  // `[text][label]`, `[label][]` and `[label]`, but not `[text](target)`.
  for (const { groups } of text.matchAll(
    /\[(?<first>[^[\]]+)\](?:\[(?<second>[^[\]]*)\]|(?!\())/gu,
  )) {
    const label = groups?.['second'] || groups?.['first'] || '';
    const target = definitions.get(toLabel(label));
    if (target !== undefined) targets.push(target);
  }
  return new Set(targets.map((target) => path.posix.normalize(target)));
}

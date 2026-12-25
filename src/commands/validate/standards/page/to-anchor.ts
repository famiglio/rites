/**
 * @file Gives the anchor of a heading.
 */

/**
 * Gives the anchor that GitHub makes for a heading.
 *
 * @param heading - What the heading says, with its backticks.
 * @returns The part of the link after `#`.
 */
export function toAnchor(heading: string): string {
  return heading
    .toLowerCase()
    .replaceAll(/[^\p{L}\p{N}\s_-]/gu, '')
    .replaceAll(/\s/gu, '-');
}

/**
 * @file Decides which version of pnpm the project should have.
 */

import type { DistTags } from './dist-tags.js';
import { parseMajor } from './parse-major.js';

/**
 * What the project should declare, and the newer major, if there is one.
 */
export interface PnpmVersionPlan {
  /**
   * The exact version, such as `12.29.0`.
   */
  readonly expected: string;
  readonly newerMajor: number | undefined;
}

/**
 * Which releases to accept.
 */
export interface PlanOptions {
  /**
   * Whether to move to the newest major.
   */
  readonly allowMajor: boolean;
}

/**
 * Finds the version that the project should declare.
 *
 * @param current - What `packageManager` holds now, such as `12.28.0`, or
 * `undefined` when missing.
 * @param tags - What the registry lists, such as `latest-12`.
 * @param options - Whether a newer major is allowed.
 * @returns The expected version, never older than the current one, and the
 * newer major.
 */
export function planPnpmVersion(
  current: string | undefined,
  tags: DistTags,
  options: PlanOptions,
): PnpmVersionPlan {
  // A range or a tag does not say which version to compare.
  const currentMajor = current === undefined ? undefined : parseMajor(current);
  if (current !== undefined && currentMajor === undefined) {
    throw new Error(
      `packageManager must hold an exact version, such as pnpm@12.29.0, not "pnpm@${current}".`,
    );
  }

  // Without a version, there is no major to stay in: take the latest one.
  const newestTag = tags['latest'];
  const newestMajor = parseMajor(newestTag ?? '');
  if (newestTag === undefined || newestMajor === undefined) {
    throw new Error('The registry has no "latest" release of pnpm.');
  }

  if (current === undefined || currentMajor === undefined) {
    return { expected: newestTag, newerMajor: undefined };
  }

  // Stay in the same major, unless the person allows a newer one.
  const hasNewerMajor = newestMajor > currentMajor;
  const tag =
    hasNewerMajor && options.allowMajor ? 'latest' : `latest-${currentMajor}`;
  const latest = tags[tag];
  if (latest === undefined || parseMajor(latest) === undefined) {
    throw new Error(`The registry has no "${tag}" release of pnpm.`);
  }

  // Never go back to an older version than the one of the project.
  const isOlder = latest.localeCompare(current, 'en', { numeric: true }) < 0;
  return {
    expected: isOlder ? current : latest,
    newerMajor: hasNewerMajor && !options.allowMajor ? newestMajor : undefined,
  };
}

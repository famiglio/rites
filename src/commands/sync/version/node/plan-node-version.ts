/**
 * @file Decides which version of Node.js the project should have.
 */

import type { NodeRelease } from './node-release.js';
import { parseMajor } from './parse-major.js';

/**
 * What the project should declare, and the newer major, if there is one.
 */
export interface NodeVersionPlan {
  readonly expected: { readonly engines: string; readonly nvmrc: string };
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
  /**
   * Whether to accept only LTS releases.
   */
  readonly lts: boolean;
}

/**
 * Finds the versions that the project should declare.
 *
 * @param nvmrc - The current version of `.nvmrc`, or `undefined` when missing.
 * @param releases - The releases of Node.js, in any order.
 * @param options - Which releases to accept.
 * @returns The expected versions, and the newer major.
 */
export function planNodeVersion(
  nvmrc: string | undefined,
  releases: readonly NodeRelease[],
  options: PlanOptions,
): NodeVersionPlan {
  // Keep the releases that the person accepts, from the oldest to the newest.
  const exactVersions = releases
    .filter((release) => !options.lts || release.lts !== false)
    .map((release) => release.version.replace(/^v/, ''))
    .filter((version) => parseMajor(version) !== undefined)
    .toSorted((a, b) => a.localeCompare(b, 'en', { numeric: true }));

  // Without .nvmrc, there is no major to stay in: take the latest one.
  if (nvmrc === undefined) {
    const latest = exactVersions.at(-1);
    const target = latest === undefined ? undefined : parseMajor(latest);
    if (latest === undefined || target === undefined) {
      throw new Error(`Node.js has no ${options.lts ? 'LTS ' : ''}release.`);
    }
    return {
      expected: { engines: `>=${target}`, nvmrc: latest },
      newerMajor: undefined,
    };
  }

  // Leave out the majors that are older than the one of the project.
  const current = parseMajor(nvmrc);
  if (current === undefined) {
    throw new Error(
      `.nvmrc must hold an exact version, such as 26.15.0, not "${nvmrc}".`,
    );
  }

  const versions = exactVersions.filter(
    (version) => (parseMajor(version) ?? 0) >= current,
  );

  // Stay in the same major, unless the person allows a newer one.
  const newest = parseMajor(versions.at(-1) ?? '') ?? current;
  const target = options.allowMajor ? newest : current;
  const latest = versions.findLast((version) => parseMajor(version) === target);
  if (latest === undefined) {
    throw new Error(
      `Node.js ${target} has no ${options.lts ? 'LTS ' : ''}release.`,
    );
  }

  return {
    expected: { engines: `>=${target}`, nvmrc: latest },
    newerMajor: newest > target ? newest : undefined,
  };
}

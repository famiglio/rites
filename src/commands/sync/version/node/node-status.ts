/**
 * @file Compares the versions of the project with the expected ones.
 */

import type { VersionStatus } from '../../../../lib/version-report.js';
import type { NodeVersions } from './node-versions.js';
import { parseMajor } from './parse-major.js';
import type { NodeVersionPlan } from './plan-node-version.js';

/**
 * Says what is wrong with the versions of a project.
 *
 * @param current - The versions that the project declares.
 * @param expected - The versions that it should declare.
 * @returns `mismatch` when `engines.node` is not for the major of `.nvmrc`,
 * even if one of them is outdated too.
 */
export function nodeStatus(
  current: NodeVersions,
  expected: NodeVersionPlan['expected'],
): VersionStatus {
  // Two files that disagree are a problem of their own.
  const { engines, nvmrc } = current;
  if (
    engines !== undefined &&
    nvmrc !== undefined &&
    engines !== `>=${parseMajor(nvmrc)}`
  ) {
    return 'mismatch';
  }
  return engines === expected.engines && nvmrc === expected.nvmrc
    ? 'ok'
    : 'outdated';
}

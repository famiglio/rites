/**
 * @file The type of a release of Node.js.
 */

/**
 * A release, as nodejs.org lists it.
 */
export interface NodeRelease {
  /**
   * The codename of the LTS line, or `false` when the release is not LTS.
   */
  readonly lts: string | false;
  /**
   * The version, such as `v26.15.0`.
   */
  readonly version: string;
}

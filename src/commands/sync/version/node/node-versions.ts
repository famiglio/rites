/**
 * @file The type of the versions that a project declares.
 */

/**
 * The versions that the project declares.
 */
export interface NodeVersions {
  /**
   * The range of `engines.node`, such as `>=26`.
   */
  readonly engines: string | undefined;
  /**
   * The content of `.nvmrc`, such as `26.15.0`, or `undefined` when missing.
   */
  readonly nvmrc: string | undefined;
}

/**
 * @file The type of the manifest of a package.
 */

/**
 * The parts of a `package.json` that this check reads.
 */
export interface Manifest {
  /**
   * The files that the package publishes. Without it, npm publishes them all.
   */
  readonly files: readonly unknown[] | undefined;
  /**
   * The name of the package.
   */
  readonly name: string;
}

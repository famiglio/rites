/**
 * @file The JSON that `rites sync version node` and `rites sync version pnpm`
 * print with `--json`. It is a public interface: scripts and other tools read
 * it, so changing or removing a field is a breaking change.
 */

/**
 * What the check found: every version is right, a version is old or missing,
 * or the files of the project disagree with each other.
 */
export type VersionStatus = 'ok' | 'outdated' | 'mismatch';

/**
 * The result of a check.
 */
export interface VersionReport {
  readonly tool: 'node' | 'pnpm';
  /**
   * What each place declared before the command ran, or `null` when missing.
   */
  readonly current: Readonly<Record<string, string | null>>;
  /**
   * The version that the project should have, with the options of the command.
   */
  readonly latest: string;
  /**
   * A newer major version that `--allow-major` would accept, or `null`.
   */
  readonly newerMajor: number | null;
  /**
   * What the check found, before `--fix` changed anything.
   */
  readonly status: VersionStatus;
  /**
   * Whether `--fix` updated the project.
   */
  readonly fixed: boolean;
}

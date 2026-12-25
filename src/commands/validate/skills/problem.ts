/**
 * @file The type of a problem in a skill.
 */

/**
 * A broken rule.
 */
export interface Problem {
  /**
   * What is wrong, and what to write instead.
   */
  readonly message: string;
  /**
   * `specification`, or the name of a rule of the skills standard.
   */
  readonly rule: string;
}

/**
 * @file The type of a `SKILL.md`, after it is read.
 */

/**
 * The parts of a `SKILL.md`.
 */
export interface SkillFile {
  readonly body: string;
  readonly fields: Readonly<Record<string, unknown>>;
  readonly lines: number;
}

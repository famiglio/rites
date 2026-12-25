/**
 * @file The type of the test that says what to skip.
 */

/**
 * Says whether to skip an absolute path.
 */
export type IsIgnored = (file: string) => boolean;

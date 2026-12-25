/**
 * @file The places that Renovate documents for its configuration.
 */

/**
 * The files that can hold the configuration, in the order of Renovate, which
 * uses only the first one. After them, it reads `package.json`.
 *
 * @see https://docs.renovatebot.com/configuration-options/#locations-for-configuration-filenames
 */
export const RENOVATE_FILES: readonly string[] = [
  'renovate.json',
  'renovate.jsonc',
  'renovate.json5',
  '.github/renovate.json',
  '.github/renovate.jsonc',
  '.github/renovate.json5',
  '.gitlab/renovate.json',
  '.gitlab/renovate.jsonc',
  '.gitlab/renovate.json5',
  '.renovaterc',
  '.renovaterc.json',
  '.renovaterc.jsonc',
  '.renovaterc.json5',
];

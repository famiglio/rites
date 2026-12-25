/**
 * @file Reads which pnpm started this command.
 */

/**
 * Reads the pnpm version from `npm_config_user_agent`.
 *
 * @param userAgent - A value such as `pnpm/12.29.0 npm/? node/? linux x64`.
 * @returns The version, or `undefined` when another package manager ran.
 */
export function parseUserAgent(userAgent = ''): string | undefined {
  return /^pnpm\/(\d+\.\d+\.\d+(?:-[\w.-]+)?)\b/.exec(userAgent)?.[1];
}

/**
 * @file The plugin manifests that the command knows.
 */

/**
 * The manifests that have the version of the plugin.
 */
export const MANIFESTS = [
  '.antigravity-plugin/plugin.json',
  '.claude-plugin/plugin.json',
  'plugin.json',
] as const;

/**
 * The relative path of one of the supported plugin manifests.
 */
export type ManifestFile = (typeof MANIFESTS)[number];

/**
 * @file The type of the tags of pnpm on the registry.
 */

/**
 * The tags of pnpm on the registry, such as `latest` and `latest-12`, with the
 * version of each.
 */
export type DistTags = Readonly<Record<string, string>>;

/**
 * @file Finds the assets that a skill uses.
 */

/**
 * Finds the assets that a skill names, by their path in `node_modules`, or in
 * `$PKG_ROOT` when the package is installed for the whole machine.
 *
 * @param skill - The text of the skill.
 * @param packageName - The `name` in its `package.json`, such as `@acme/tool`.
 * @returns The paths, relative to `assets/`.
 */
export function findNamedAssets(
  skill: string,
  packageName: string,
): Set<string> {
  const prefixes = [`node_modules/${packageName}/assets/`, '$PKG_ROOT/'];
  const files = prefixes
    // Each part after a prefix starts with the path of an asset.
    .flatMap((prefix) => skill.split(prefix).slice(1))
    // A dot at the end closes the sentence.
    .map((text) => /^[\w./-]*[\w-]/u.exec(text)?.[0])
    .filter((file) => file !== undefined);

  return new Set(files);
}

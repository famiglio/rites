/**
 * @file Prints data for other tools.
 */

/**
 * Prints data for other tools as JSON on the standard output, without colors,
 * also under `FORCE_COLOR`.
 *
 * @param data - What to print.
 */
export function printJson(data: object): void {
  console.log(JSON.stringify(data, undefined, 2));
}

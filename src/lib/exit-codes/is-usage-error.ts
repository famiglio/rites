/**
 * @file Tells a wrong command line from the other errors.
 */

/**
 * Says whether an error comes from `parseArgs`, which refused the arguments.
 *
 * @param error - Any thrown value.
 * @returns Whether its code starts with `ERR_PARSE_ARGS_`.
 */
export function isUsageError(error: unknown): boolean {
  return (
    error instanceof Error &&
    'code' in error &&
    typeof error.code === 'string' &&
    error.code.startsWith('ERR_PARSE_ARGS_')
  );
}

/**
 * @file Finds why a person could not start a workflow.
 */

import { parse } from 'yaml';

import { isRecord } from './is-record.js';

/**
 * Finds why a person could not start a workflow without inputs.
 *
 * @param content - The YAML of the workflow.
 * @returns What is wrong, or `undefined` when it can start.
 */
export function findStartProblem(content: string): string | undefined {
  // Read the events that start the workflow.
  const workflow: unknown = parse(content);
  const events = isRecord(workflow) ? workflow['on'] : undefined;
  // GitHub accepts one name, a list of names, or an object with the options.
  if (events === 'workflow_dispatch') return undefined;
  if (Array.isArray(events) && events.includes('workflow_dispatch')) {
    return undefined;
  }
  if (!isRecord(events) || !('workflow_dispatch' in events)) {
    return 'it has no "workflow_dispatch" trigger, so nobody can start it. Add it under "on"';
  }

  // This command gives no inputs, so none can be required.
  const dispatch = events['workflow_dispatch'];
  const inputs = isRecord(dispatch) ? dispatch['inputs'] : undefined;
  const required = Object.entries(isRecord(inputs) ? inputs : {})
    .filter(
      ([, input]) =>
        isRecord(input) && input['required'] === true && !('default' in input),
    )
    .map(([name]) => name);
  return required.length === 0
    ? undefined
    : `it needs the inputs ${required.join(', ')}, which this command does not have. Give each one a default`;
}

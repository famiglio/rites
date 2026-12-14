/**
 * @file Parses the ruleset file, `.github/rulesets/protect-default-branch.json`,
 * with a strict schema: a wrong type, a missing field or an unknown field is an
 * error that names the field (IV-1, IV-2).
 */

/**
 * An actor that may bypass the ruleset.
 */
export interface RulesetBypassActor {
  /**
  The numeric ID of the actor, or `null` for every actor of the type.
  */
  actor_id?: number | null;
  /**
  The kind of actor.
  */
  actor_type:
    | 'Integration'
    | 'OrganizationAdmin'
    | 'RepositoryRole'
    | 'Team'
    | 'DeployKey';
  /**
  When the actor may bypass the ruleset.
  */
  bypass_mode?: 'always' | 'pull_request' | 'exempt';
}

/**
 * A status check that the ruleset requires.
 */
export interface RulesetStatusCheck {
  /**
  The name of the check, as its runner reports it.
  */
  context: string;
  /**
  The ID of the GitHub App that reports it, or `null` for any.
  */
  integration_id?: number | null;
}

/**
 * The settings of the `pull_request` rule.
 */
export interface PullRequestParameters {
  /**
  The merge methods that the rule allows.
  */
  allowed_merge_methods?: Array<'merge' | 'squash' | 'rebase'>;
  /**
  Whether a push dismisses the approving reviews.
  */
  dismiss_stale_reviews_on_push: boolean;
  /**
  Whether a code owner must approve.
  */
  require_code_owner_review: boolean;
  /**
  Whether someone other than the last pusher must approve.
  */
  require_last_push_approval: boolean;
  /**
  How many approving reviews a merge needs.
  */
  required_approving_review_count: number;
  /**
  Whether every review thread must be resolved before a merge.
  */
  required_review_thread_resolution: boolean;
}

/**
 * The settings of the `required_status_checks` rule.
 */
export interface StatusChecksParameters {
  /**
  Whether the checks are skipped when a branch is created.
  */
  do_not_enforce_on_create?: boolean;
  /**
  The checks that must pass before a merge.
  */
  required_status_checks: RulesetStatusCheck[];
  /**
  Whether a branch must be up to date with its base before a merge.
  */
  strict_required_status_checks_policy: boolean;
}

/**
 * A rule of the ruleset.
 */
export type RulesetRule =
  | {
      /**
      A rule without settings.
      */
      type:
        | 'creation'
        | 'update'
        | 'deletion'
        | 'required_linear_history'
        | 'required_signatures'
        | 'non_fast_forward';
    }
  | {
      /**
      The rule on pull requests.
      */
      type: 'pull_request';
      /**
      Its settings.
      */
      parameters: PullRequestParameters;
    }
  | {
      /**
      The rule on required checks.
      */
      type: 'required_status_checks';
      /**
      Its settings.
      */
      parameters: StatusChecksParameters;
    };

/**
 * The ruleset file, as the GitHub API accepts it.
 */
export interface RulesetConfig {
  /**
  The display name on GitHub, which also finds the ruleset to update.
  */
  name: string;
  /**
  The kind of ref the ruleset targets.
  */
  target: 'branch' | 'tag' | 'push';
  /**
  Whether the ruleset is enforced.
  */
  enforcement: 'disabled' | 'active' | 'evaluate';
  /**
  The refs the ruleset targets.
  */
  conditions?: {
    /**
    The ref name patterns to include and exclude.
    */
    ref_name?: { include: string[]; exclude: string[] };
  };
  /**
  The actors that may bypass the ruleset.
  */
  bypass_actors?: RulesetBypassActor[];
  /**
  What the targeted refs must respect, such as no deletion.
  */
  rules: RulesetRule[];
}

const PARAMETERLESS_RULE_TYPES = [
  'creation',
  'update',
  'deletion',
  'required_linear_history',
  'required_signatures',
  'non_fast_forward',
] as const;

/**
 * The most approving reviews that GitHub's pull request rule accepts.
 */
const MAX_APPROVING_REVIEW_COUNT = 10;

/**
 * Reads values of the ruleset file and reports the first problem with the
 * path of the field.
 */
class Reader {
  readonly #file: string;

  /**
   * Creates a reader of one ruleset file.
   *
   * @param file - The path of the file, for the error messages.
   */
  constructor(file: string) {
    this.#file = file;
  }

  /**
   * Creates the error for a field.
   *
   * @param field - The path of the field, such as `rules[0].type`.
   * @param problem - What is wrong with it.
   * @returns The error.
   */
  fail(field: string, problem: string): Error {
    return new Error(`Ruleset file "${this.#file}": "${field}" ${problem}.`);
  }

  /**
   * Reads a JSON object that holds only the allowed keys.
   *
   * @param value - The value to read.
   * @param field - The path of the field.
   * @param keys - The keys the object may hold.
   * @returns The value, as a record of its fields.
   */
  object(
    value: unknown,
    field: string,
    keys: readonly string[],
  ): Readonly<Record<string, unknown>> {
    if (typeof value !== 'object' || value === null || Array.isArray(value)) {
      throw this.fail(field, 'must be a JSON object');
    }

    const record = value as Readonly<Record<string, unknown>>;
    const unknownKey = Object.keys(record).find((key) => !keys.includes(key));

    if (unknownKey !== undefined) {
      throw this.fail(`${field}.${unknownKey}`, 'is not a known field');
    }

    return record;
  }

  /**
   * Reads an array.
   *
   * @param value - The value to read.
   * @param field - The path of the field.
   * @returns The value, as an array of unchecked items.
   */
  array(value: unknown, field: string): readonly unknown[] {
    if (!Array.isArray(value)) {
      throw this.fail(field, 'must be an array');
    }

    return value;
  }

  /**
   * Reads a string that is not blank.
   *
   * @param value - The value to read.
   * @param field - The path of the field.
   * @returns The string.
   */
  text(value: unknown, field: string): string {
    if (typeof value !== 'string' || value.trim() === '') {
      throw this.fail(field, 'must be a non-empty string');
    }

    return value;
  }

  /**
   * Reads an array of strings that are not blank.
   *
   * @param value - The value to read.
   * @param field - The path of the field.
   * @returns The strings.
   */
  texts(value: unknown, field: string): string[] {
    return this.array(value, field).map((item, index) =>
      this.text(item, `${field}[${index}]`),
    );
  }

  /**
   * Reads a boolean.
   *
   * @param value - The value to read.
   * @param field - The path of the field.
   * @returns The boolean.
   */
  flag(value: unknown, field: string): boolean {
    if (typeof value !== 'boolean') {
      throw this.fail(field, 'must be a boolean');
    }

    return value;
  }

  /**
   * Reads an integer of 0 or more.
   *
   * @param value - The value to read.
   * @param field - The path of the field.
   * @param max - The largest value allowed, when there is one.
   * @returns The integer.
   */
  count(value: unknown, field: string, max?: number): number {
    if (
      typeof value !== 'number' ||
      !Number.isSafeInteger(value) ||
      value < 0
    ) {
      throw this.fail(field, 'must be a non-negative integer');
    }

    if (max !== undefined && value > max) {
      throw this.fail(field, `must be at most ${max}`);
    }

    return value;
  }

  /**
   * Reads `null` or an integer of 0 or more.
   *
   * @param value - The value to read.
   * @param field - The path of the field.
   * @returns The integer, or `null`.
   */
  id(value: unknown, field: string): number | null {
    return value === null ? null : this.count(value, field);
  }

  /**
   * Reads one of the allowed strings.
   *
   * @param value - The value to read.
   * @param allowed - The strings it may be.
   * @param field - The path of the field.
   * @returns The string.
   */
  oneOf<T extends string>(
    value: unknown,
    allowed: readonly T[],
    field: string,
  ): T {
    const match = allowed.find((item) => item === value);

    if (match === undefined) {
      throw this.fail(field, `must be one of ${allowed.join(', ')}`);
    }

    return match;
  }
}

/**
 * Reads the `conditions` of the ruleset.
 *
 * @param read - The reader of the file.
 * @param value - The unchecked `conditions` field.
 * @returns The ref name patterns to include and exclude.
 */
function readConditions(
  read: Reader,
  value: unknown,
): NonNullable<RulesetConfig['conditions']> {
  const conditions = read.object(value, 'conditions', ['ref_name']);

  if (conditions['ref_name'] === undefined) {
    return {};
  }

  const refName = read.object(conditions['ref_name'], 'conditions.ref_name', [
    'include',
    'exclude',
  ]);

  return {
    ref_name: {
      include: read.texts(refName['include'], 'conditions.ref_name.include'),
      exclude: read.texts(refName['exclude'], 'conditions.ref_name.exclude'),
    },
  };
}

/**
 * Reads the `bypass_actors` of the ruleset.
 *
 * @param read - The reader of the file.
 * @param value - The value of `bypass_actors`.
 * @returns The actors, with their type and mode checked.
 */
function readBypassActors(read: Reader, value: unknown): RulesetBypassActor[] {
  return read.array(value, 'bypass_actors').map((item, index) => {
    const field = `bypass_actors[${index}]`;
    const actor = read.object(item, field, [
      'actor_id',
      'actor_type',
      'bypass_mode',
    ]);

    return {
      ...(actor['actor_id'] !== undefined && {
        actor_id: read.id(actor['actor_id'], `${field}.actor_id`),
      }),
      actor_type: read.oneOf(
        actor['actor_type'],
        [
          'Integration',
          'OrganizationAdmin',
          'RepositoryRole',
          'Team',
          'DeployKey',
        ],
        `${field}.actor_type`,
      ),
      ...(actor['bypass_mode'] !== undefined && {
        bypass_mode: read.oneOf(
          actor['bypass_mode'],
          ['always', 'pull_request', 'exempt'],
          `${field}.bypass_mode`,
        ),
      }),
    };
  });
}

/**
 * Reads the settings of a `pull_request` rule.
 *
 * @param read - The reader of the file.
 * @param value - The unchecked `parameters` field.
 * @param field - The path of `parameters`.
 * @returns The settings.
 */
function readPullRequestParameters(
  read: Reader,
  value: unknown,
  field: string,
): PullRequestParameters {
  const parameters = read.object(value, field, [
    'allowed_merge_methods',
    'dismiss_stale_reviews_on_push',
    'require_code_owner_review',
    'require_last_push_approval',
    'required_approving_review_count',
    'required_review_thread_resolution',
  ]);
  const methods = parameters['allowed_merge_methods'];

  if (
    methods !== undefined &&
    read.array(methods, `${field}.allowed_merge_methods`).length === 0
  ) {
    throw read.fail(`${field}.allowed_merge_methods`, 'must not be empty');
  }

  return {
    ...(methods !== undefined && {
      allowed_merge_methods: read
        .array(methods, `${field}.allowed_merge_methods`)
        .map((method, index) =>
          read.oneOf(
            method,
            ['merge', 'squash', 'rebase'],
            `${field}.allowed_merge_methods[${index}]`,
          ),
        ),
    }),
    dismiss_stale_reviews_on_push: read.flag(
      parameters['dismiss_stale_reviews_on_push'],
      `${field}.dismiss_stale_reviews_on_push`,
    ),
    require_code_owner_review: read.flag(
      parameters['require_code_owner_review'],
      `${field}.require_code_owner_review`,
    ),
    require_last_push_approval: read.flag(
      parameters['require_last_push_approval'],
      `${field}.require_last_push_approval`,
    ),
    required_approving_review_count: read.count(
      parameters['required_approving_review_count'],
      `${field}.required_approving_review_count`,
      MAX_APPROVING_REVIEW_COUNT,
    ),
    required_review_thread_resolution: read.flag(
      parameters['required_review_thread_resolution'],
      `${field}.required_review_thread_resolution`,
    ),
  };
}

/**
 * Reads the settings of a `required_status_checks` rule.
 *
 * @param read - The reader of the file.
 * @param value - The unchecked `parameters` field.
 * @param field - The path of `parameters`.
 * @returns The settings.
 */
function readStatusChecksParameters(
  read: Reader,
  value: unknown,
  field: string,
): StatusChecksParameters {
  const parameters = read.object(value, field, [
    'do_not_enforce_on_create',
    'required_status_checks',
    'strict_required_status_checks_policy',
  ]);
  const checksField = `${field}.required_status_checks`;

  return {
    ...(parameters['do_not_enforce_on_create'] !== undefined && {
      do_not_enforce_on_create: read.flag(
        parameters['do_not_enforce_on_create'],
        `${field}.do_not_enforce_on_create`,
      ),
    }),
    required_status_checks: read
      .array(parameters['required_status_checks'], checksField)
      .map((item, index) => {
        const checkField = `${checksField}[${index}]`;
        const check = read.object(item, checkField, [
          'context',
          'integration_id',
        ]);

        return {
          context: read.text(check['context'], `${checkField}.context`),
          ...(check['integration_id'] !== undefined && {
            integration_id: read.id(
              check['integration_id'],
              `${checkField}.integration_id`,
            ),
          }),
        };
      }),
    strict_required_status_checks_policy: read.flag(
      parameters['strict_required_status_checks_policy'],
      `${field}.strict_required_status_checks_policy`,
    ),
  };
}

/**
 * Reads the `rules` of the ruleset.
 *
 * @param read - The reader of the file.
 * @param value - The unchecked `rules` field.
 * @returns The rules, each with its settings checked.
 */
function readRules(read: Reader, value: unknown): RulesetRule[] {
  return read.array(value, 'rules').map((item, index): RulesetRule => {
    const field = `rules[${index}]`;
    const rule = read.object(item, field, ['type', 'parameters']);
    const type = rule['type'];
    const parameters = rule['parameters'];
    const simpleType = PARAMETERLESS_RULE_TYPES.find((name) => name === type);

    if (simpleType !== undefined) {
      if (parameters !== undefined) {
        throw read.fail(
          `${field}.parameters`,
          `is not allowed for the rule type ${simpleType}`,
        );
      }

      return { type: simpleType };
    }

    if (type === 'pull_request') {
      return {
        type,
        parameters: readPullRequestParameters(
          read,
          parameters,
          `${field}.parameters`,
        ),
      };
    }

    if (type === 'required_status_checks') {
      return {
        type,
        parameters: readStatusChecksParameters(
          read,
          parameters,
          `${field}.parameters`,
        ),
      };
    }

    throw read.fail(`${field}.type`, 'is not a supported rule type');
  });
}

/**
 * Parses the text of a ruleset file.
 *
 * @param text - The JSON text of the file.
 * @param file - The path of the file, for the error messages.
 * @returns The ruleset, ready to send to the GitHub API.
 * @throws {Error} When the text is not JSON, or does not match the schema.
 */
export function parseRulesetConfig(text: string, file: string): RulesetConfig {
  let value: unknown;

  try {
    value = JSON.parse(text);
  } catch (error: unknown) {
    throw new Error(`Ruleset file "${file}" is not valid JSON.`, {
      cause: error,
    });
  }

  const read = new Reader(file);
  const root = read.object(value, 'ruleset', [
    'name',
    'target',
    'enforcement',
    'conditions',
    'bypass_actors',
    'rules',
  ]);

  return {
    name: read.text(root['name'], 'name'),
    target: read.oneOf(root['target'], ['branch', 'tag', 'push'], 'target'),
    enforcement: read.oneOf(
      root['enforcement'],
      ['disabled', 'active', 'evaluate'],
      'enforcement',
    ),
    ...(root['conditions'] !== undefined && {
      conditions: readConditions(read, root['conditions']),
    }),
    ...(root['bypass_actors'] !== undefined && {
      bypass_actors: readBypassActors(read, root['bypass_actors']),
    }),
    rules: readRules(read, root['rules']),
  };
}

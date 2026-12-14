/**
 * @file Tests of the ruleset file schema: the ruleset of this repository
 * parses, and each kind of malformed file is rejected with the path of the
 * field.
 */

import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { parseRulesetConfig } from '../src/settings/ruleset-config.js';

const FILE = 'ruleset.json';

/**
 * A valid ruleset, to change one field at a time.
 *
 * @returns A new copy of the ruleset.
 */
function validRuleset(): Record<string, unknown> {
  return {
    name: 'Protect the default branch',
    target: 'branch',
    enforcement: 'active',
    conditions: { ref_name: { include: ['~DEFAULT_BRANCH'], exclude: [] } },
    bypass_actors: [
      {
        actor_id: null,
        actor_type: 'OrganizationAdmin',
        bypass_mode: 'always',
      },
    ],
    rules: [
      { type: 'deletion' },
      {
        type: 'pull_request',
        parameters: {
          allowed_merge_methods: ['squash'],
          dismiss_stale_reviews_on_push: false,
          require_code_owner_review: false,
          require_last_push_approval: false,
          required_approving_review_count: 0,
          required_review_thread_resolution: false,
        },
      },
      {
        type: 'required_status_checks',
        parameters: {
          strict_required_status_checks_policy: false,
          required_status_checks: [
            { context: 'Code quality', integration_id: 1 },
          ],
        },
      },
    ],
  };
}

/**
 * Parses a ruleset given as a value.
 *
 * @param value - The ruleset.
 * @returns The parsed ruleset.
 */
function parse(value: unknown): ReturnType<typeof parseRulesetConfig> {
  return parseRulesetConfig(JSON.stringify(value), FILE);
}

describe('parseRulesetConfig', () => {
  it('parses the ruleset of this repository', () => {
    const text = readFileSync(
      new URL(
        '../.github/rulesets/protect-default-branch.json',
        import.meta.url,
      ),
      'utf8',
    );

    expect(parseRulesetConfig(text, FILE)).toEqual(JSON.parse(text));
  });

  it('keeps a valid ruleset as it is', () => {
    expect(parse(validRuleset())).toEqual(validRuleset());
  });

  it('rejects text that is not JSON', () => {
    expect(() => parseRulesetConfig('{', FILE)).toThrow(
      'Ruleset file "ruleset.json" is not valid JSON.',
    );
  });

  it('rejects an unknown field, with its path', () => {
    expect(() => parse({ ...validRuleset(), extra: true })).toThrow(
      '"ruleset.extra" is not a known field',
    );
  });

  it('rejects a value outside the allowed ones', () => {
    expect(() => parse({ ...validRuleset(), enforcement: 'on' })).toThrow(
      '"enforcement" must be one of disabled, active, evaluate',
    );
  });

  it('rejects a missing name', () => {
    const { name: _name, ...ruleset } = validRuleset();

    expect(() => parse(ruleset)).toThrow('"name" must be a non-empty string');
  });

  it('rejects settings on a rule that has none', () => {
    expect(() =>
      parse({
        ...validRuleset(),
        rules: [{ type: 'deletion', parameters: {} }],
      }),
    ).toThrow(
      '"rules[0].parameters" is not allowed for the rule type deletion',
    );
  });

  it('rejects a rule type it does not support', () => {
    expect(() =>
      parse({ ...validRuleset(), rules: [{ type: 'file_path_restriction' }] }),
    ).toThrow('"rules[0].type" is not a supported rule type');
  });

  it('rejects a negative review count', () => {
    const ruleset = validRuleset();
    const rules = ruleset['rules'] as Array<{ parameters?: object }>;

    rules[1] = {
      ...rules[1],
      parameters: {
        ...rules[1]?.parameters,
        required_approving_review_count: -1,
      },
    };

    expect(() => parse(ruleset)).toThrow(
      '"rules[1].parameters.required_approving_review_count" must be a non-negative integer',
    );
  });

  it('rejects more than 10 approving reviews, and accepts 10', () => {
    const ruleset = validRuleset();
    const rules = ruleset['rules'] as Array<{ parameters?: object }>;
    const withCount = (count: number): void => {
      rules[1] = {
        ...rules[1],
        parameters: {
          ...rules[1]?.parameters,
          required_approving_review_count: count,
        },
      };
    };

    withCount(10);
    expect(() => parse(ruleset)).not.toThrow();

    withCount(11);
    expect(() => parse(ruleset)).toThrow(
      '"rules[1].parameters.required_approving_review_count" must be at most 10',
    );
  });

  it('names the merge methods when they are not a list', () => {
    const ruleset = validRuleset();
    const rules = ruleset['rules'] as Array<{ parameters?: object }>;

    rules[1] = {
      ...rules[1],
      parameters: { ...rules[1]?.parameters, allowed_merge_methods: 'squash' },
    };

    expect(() => parse(ruleset)).toThrow(
      '"rules[1].parameters.allowed_merge_methods"',
    );
  });

  it('rejects an empty list of merge methods', () => {
    const ruleset = validRuleset();
    const rules = ruleset['rules'] as Array<{ parameters?: object }>;

    rules[1] = {
      ...rules[1],
      parameters: { ...rules[1]?.parameters, allowed_merge_methods: [] },
    };

    expect(() => parse(ruleset)).toThrow(
      '"rules[1].parameters.allowed_merge_methods" must not be empty',
    );
  });

  it('rejects a status check without a name', () => {
    const ruleset = validRuleset();
    const rules = ruleset['rules'] as Array<{ parameters?: object }>;

    rules[2] = {
      ...rules[2],
      parameters: {
        strict_required_status_checks_policy: false,
        required_status_checks: [{ context: ' ' }],
      },
    };

    expect(() => parse(ruleset)).toThrow(
      '"rules[2].parameters.required_status_checks[0].context" must be a non-empty string',
    );
  });
});

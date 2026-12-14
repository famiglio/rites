# Configurations

Each configuration is an array of flat configuration objects, available as `famiglio.configs.<name>`.

| Name          | Lints                          | Holds                                                                                                |
| ------------- | ------------------------------ | ---------------------------------------------------------------------------------------------------- |
| `recommended` | Every file type below          | The JavaScript and TypeScript rules, plus `json`, `markdown`, `css` and `shell-bash`, then Prettier. |
| `nextjs`      | Every file type below          | Everything in `recommended`, plus React, React Hooks and Next.js Core Web Vitals rules.              |
| `json`        | `*.json`, `*.jsonc`, `*.json5` | `@eslint/json` rules.                                                                                |
| `markdown`    | `*.md`                         | `@eslint/markdown` rules, as GitHub Flavored Markdown with YAML front matter.                        |
| `css`         | `*.css`                        | `@eslint/css` rules.                                                                                 |
| `shell-bash`  | `*.sh`, `*.bash`               | `@eslint/shell` rules.                                                                               |

## Choose

- **Any project:** `recommended`.
- **A Next.js application:** `nextjs`. It allows the camelCase dynamic route segments of Next.js in file names, such as `[productId].ts`.
- **Only some file types:** `json`, `markdown`, `css` or `shell-bash` on their own, when the project does not want `recommended`. They do not lint JavaScript or TypeScript.

Never combine `recommended` and `nextjs`: `nextjs` already holds `recommended`, so its rules would apply twice.

## JSON With Comments

`json` parses `tsconfig*.json`, `.vscode/*.json` and `*.jsonc` as JSON with comments, and every other `*.json` as plain JSON. To parse another file with comments, add a configuration object after it:

```js
{
  files: ['config/*.json'],
  language: 'json/jsonc',
}
```

## Markdown Alerts

`markdown` accepts the GitHub alerts, such as `> [!NOTE]` and `> [!WARNING]`: they are not reported as missing label references.

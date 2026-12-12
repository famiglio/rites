# Customize the Prompt

Put every option in the object passed to `definePrompt`, after `...config`:

```js
import { definePrompt } from 'czg';
import { config } from '@famiglio/cz-config';

export default definePrompt({
  ...config,
  useEmoji: true,
  alias: { ...config.alias, b: 'chore(release): bump' },
});
```

| Goal                               | Option                                                                   |
| ---------------------------------- | ------------------------------------------------------------------------ |
| Add the emoji to the commit header | `useEmoji: true`                                                         |
| Suggest subjects with AI           | `useAI: true` (see the czg documentation for the API key)                |
| Allow custom scopes                | `allowCustomScopes: true` (also allow them in Commitlint's `scope-enum`) |
| Disallow empty scopes              | `allowEmptyScopes: false`                                                |
| Turn off `!` on breaking changes   | `markBreakingChangeMode: false`                                          |
| Skip questions                     | `skipQuestions: ['body', 'footerPrefix', 'footer']`                      |
| Add an alias (`czg :<alias>`)      | `alias: { ...config.alias, b: 'chore(release): bump' }`                  |

- Spread `config.alias` when you add an alias, or the `fd` alias of the package is lost.
- With `useEmoji: true`, the header starts with the type and the emoji, such as `feat: ✨ add a page`. Commitlint accepts it, because the subject still starts with a lowercase letter.
- Keep `types`, `scopes` and `maxHeaderLength`: Commitlint rejects messages that do not match them.

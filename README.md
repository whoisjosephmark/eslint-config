# @josephmark/eslint-config

The Josephmark team's basic typescript linter config

## Installation

`npm i -D @josephmark/eslint-config`

## Usage

Add this to your eslint config `eslint.config.js` or `eslint.config.mjs`

```js
import jm from "@josephmark/eslint-config"

export default [
  ...jm,
  // Add any additional rules here
]
```

## Compatibility

Requires ESLint 9 or 10 with a flat config (`eslint.config.js` / `eslint.config.mjs`).

## Development

`npm test` lints this repo with its own config, then runs the tests in `test/*.test.mjs` with Node's test runner.
The tests lint code snippets as if they lived in the small project in `test/fixtures` (which has a `tsconfig.json`
with an `@/*` path alias), and assert which rules do and don't fire, and what `--fix` produces.

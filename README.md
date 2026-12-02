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

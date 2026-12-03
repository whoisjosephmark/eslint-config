import path from "node:path"
import { fileURLToPath } from "node:url"

import { ESLint } from "eslint"

const testDir = path.dirname(fileURLToPath(import.meta.url))

/** A small project (with a tsconfig and `@/*` path alias) that test code is linted as if it lived in */
export const fixturesDir = path.join(testDir, "fixtures")

// The TypeScript import resolver finds tsconfig.json from the working directory, as it would in a real project.
// Each test file runs in its own process, so this doesn't leak.
process.chdir(fixturesDir)

const options = {
  cwd: fixturesDir,
  overrideConfigFile: path.join(testDir, "..", "eslint.config.mjs"),
}

const linter = new ESLint(options)
const fixer = new ESLint({ ...options, fix: true })

/**
 * Lint `code` as though it were the file `src/<filename>` in the fixture project.
 * Fails loudly on parse errors so a broken fixture can't masquerade as a passing test.
 */
export async function lint(code, filename) {
  const [result] = await linter.lintText(code, { filePath: path.join(fixturesDir, "src", filename) })
  const fatal = result.messages.find((message) => message.fatal)
  if (fatal) {
    throw new Error(`Failed to parse ${filename}: ${fatal.message}`)
  }
  return result.messages
}

/** The rule ids reported for `code` */
export async function ruleIds(code, filename) {
  return (await lint(code, filename)).map((message) => message.ruleId)
}

/** The messages reported for `code` by one rule */
export async function messagesFor(rule, code, filename) {
  return (await lint(code, filename)).filter((message) => message.ruleId === rule)
}

/** The output of `eslint --fix` for `code` */
export async function fix(code, filename) {
  const [result] = await fixer.lintText(code, { filePath: path.join(fixturesDir, "src", filename) })
  return result.output ?? code
}

/** Join lines into source code with a trailing newline */
export const source = (...lines) => `${lines.join("\n")}\n`

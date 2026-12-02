import assert from "node:assert/strict"
import { describe, it } from "node:test"

import { fix, lint, messagesFor, ruleIds, source } from "./helpers.mjs"

describe("config", () => {
  it("lints idiomatic JavaScript without complaint", async () => {
    const code = source(
      'import { legacy } from "./legacy"',
      "",
      "export const double = (value) => value * 2 + legacy",
      "export const nullish = globalThis.thing?.value ?? null"
    )
    assert.deepEqual(await lint(code, "clean.js"), [])
  })

  it("lints idiomatic TypeScript without complaint", async () => {
    const code = source(
      'import path from "node:path"',
      "",
      'import { client } from "@/lib/client"',
      "",
      'import { format } from "@/utils/format"',
      "",
      'import { sibling } from "./sibling"',
      "",
      'import type { Thing } from "@/types"',
      "",
      "const describeThing = (thing: Thing, _unused: unknown): string =>",
      "  [path.basename(thing.id), format(sibling), String(client)].join(' ')",
      "",
      "export default describeThing"
    )
    assert.deepEqual(await lint(code, "clean.ts"), [])
  })
})

describe("airbnb base rules", () => {
  it("disallows var", async () => {
    assert.ok((await ruleIds("var a = 1\nexport default a\n", "var.js")).includes("no-var"))
  })

  it("disallows ++", async () => {
    assert.ok((await ruleIds("let a = 1\na++\nexport default a\n", "plusplus.js")).includes("no-plusplus"))
  })

  it("requires braces on every block", async () => {
    const code = source("export const check = (a) => {", "  if (a) return 1", "  return 2", "}")
    assert.ok((await ruleIds(code, "curly.js")).includes("curly"))
  })
})

describe("project overrides", () => {
  it("allows console, underscores, any, snake_case and expression-bodied arrows", async () => {
    const code = source(
      "export const snake_case = (_value: any) => {",
      "  console.log(_value.__private)",
      "  return _value",
      "}",
      "export const other = 1"
    )
    assert.deepEqual(await lint(code, "relaxed.ts"), [])
  })

  it("reports unused variables unless prefixed with _", async () => {
    const code = source("const unused = 1", "const _ignored = 2", "export const used = 3")
    const messages = await messagesFor("@typescript-eslint/no-unused-vars", code, "unused.ts")
    assert.equal(messages.length, 1)
    assert.match(messages[0].message, /'unused'/)
  })

  it("uses the TypeScript-aware no-shadow", async () => {
    const code = source("const value = 1", "export const read = (value: number) => value", "export default value")
    const ids = await ruleIds(code, "shadow.ts")
    assert.ok(ids.includes("@typescript-eslint/no-shadow"))
    assert.ok(!ids.includes("no-shadow"))
  })
})

describe("prettier compatibility", () => {
  it("leaves formatting to prettier", async () => {
    const code = source("export const a = {b: 'c', d: \"e\"};", "export const f = [1,2,3];")
    assert.deepEqual(await lint(code, "formatting.js"), [])
  })
})

describe("globals", () => {
  it("knows about browser, node and modern globals", async () => {
    const code = source(
      "export const env = [window.location, document.title, process.env.NODE_ENV, globalThis.structuredClone]"
    )
    assert.deepEqual(await messagesFor("no-undef", code, "globals.js"), [])
  })
})

describe("imports", () => {
  it("resolves relative, aliased and package imports in TypeScript", async () => {
    const code = source(
      'import ts from "typescript"',
      "",
      'import { format } from "@/utils/format"',
      "",
      'import { sibling } from "./sibling"',
      "",
      "export const all = [ts.version, format, sibling]"
    )
    assert.deepEqual(await messagesFor("import/no-unresolved", code, "resolve.ts"), [])
  })

  it("reports unresolvable imports", async () => {
    const code = source('import { nope } from "./does-not-exist"', "", "export default nope")
    assert.equal((await messagesFor("import/no-unresolved", code, "unresolved.ts")).length, 1)
  })

  it("warns about file extensions in imports", async () => {
    const code = source('import { sibling } from "./sibling.ts"', "", "export default sibling")
    const [message] = await messagesFor("import/extensions", code, "extensions.ts")
    assert.equal(message?.severity, 1)
  })

  it("allows file extensions on .mjs imports", async () => {
    const code = source('import { esm } from "./esm.mjs"', "", "export default esm")
    assert.deepEqual(await messagesFor("import/extensions", code, "mjs-extension.js"), [])
  })

  it("requires imports to come first", async () => {
    const code = source('import { sibling } from "./sibling"', "", "sibling.toString()", 'import ts from "typescript"')
    assert.ok((await ruleIds(code, "first.ts")).includes("import/first"))
  })

  it("does not report named imports TypeScript already checks", async () => {
    const code = source('import { missing } from "./sibling"', "", "export default missing")
    assert.ok(!(await ruleIds(code, "named.ts")).includes("import/named"))
  })
})

describe("import ordering", () => {
  it("warns when imports are out of order", async () => {
    const code = source(
      'import { sibling } from "./sibling"',
      'import path from "node:path"',
      "",
      "export default [sibling, path]"
    )
    const messages = await messagesFor("import/order", code, "order-warn.ts")
    assert.ok(messages.length > 0)
    assert.ok(messages.every((message) => message.severity === 1))
  })

  it("sorts builtins, packages, @/lib, @/utils, internal, relative, then types", async () => {
    const shuffled = source(
      'import type { Thing } from "@/types"',
      'import { sibling } from "./sibling"',
      'import { useThing } from "@/hooks/useThing"',
      'import { format } from "@/utils/format"',
      'import { client } from "@/lib/client"',
      'import ts from "typescript"',
      'import fs from "node:fs"',
      'import path from "node:path"',
      "",
      "export const all: unknown[] = [sibling, useThing, format, client, ts, fs, path] satisfies Thing[] | unknown[]"
    )
    const sorted = source(
      'import fs from "node:fs"',
      'import path from "node:path"',
      "",
      'import ts from "typescript"',
      "",
      'import { client } from "@/lib/client"',
      "",
      'import { format } from "@/utils/format"',
      "",
      'import { useThing } from "@/hooks/useThing"',
      "",
      'import { sibling } from "./sibling"',
      "",
      'import type { Thing } from "@/types"',
      "",
      "export const all: unknown[] = [sibling, useThing, format, client, ts, fs, path] satisfies Thing[] | unknown[]"
    )
    assert.equal(await fix(shuffled, "order-fix.ts"), sorted)
  })
})

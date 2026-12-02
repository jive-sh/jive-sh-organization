import assert from "node:assert/strict"
import { createHash } from "node:crypto"
import { mkdir } from "node:fs/promises"
import { isAbsolute, join } from "node:path"

const { WORKFLOW_PACKAGE: name, WORKFLOW_VERSION: version, SOURCE_SHA: head, PREPARED_DIR: output, RESOURCE_BINDINGS = "[]" } = process.env
assert(name && /^jive-agentic-workflow-[a-z0-9][a-z0-9._-]*$/.test(name) && name.length <= 214, "expected a public workflow package name")
assert(version && /^\d+\.\d+\.\d+(?:-[\w.-]+)?(?:\+[\w.-]+)?$/.test(version) && version.length <= 128, "expected an exact workflow package version")
assert(head && /^[a-f0-9]{40}$/.test(head), "expected an exact repository head")
assert(output && isAbsolute(output), "expected an absolute artifact path")
const git = Bun.spawnSync(["git", "rev-parse", "HEAD"])
assert.equal(git.stdout.toString().trim(), head, "source checkout differs from the requested head")

type Binding = { workflow: string; resource: string; connection: string; instance: string }
const fields = ["workflow", "resource", "connection", "instance"] as const
const parseBindings = (value: unknown): Binding[] => {
  assert(Array.isArray(value), "expected a resource binding list")
  return value.map((binding: unknown) => {
    assert(binding && typeof binding === "object", "expected a resource binding")
    const row = binding as Record<string, unknown>
    assert(fields.every((field) => typeof row[field] === "string" && row[field].trim().length > 0), "invalid resource binding")
    assert(row.instance !== "*", "a binding must identify one instance")
    return Object.fromEntries(fields.map((field) => [field, row[field]])) as Binding
  })
}
const key = ({ workflow, resource }: Binding) => JSON.stringify([workflow, resource])
const requested = parseBindings(JSON.parse(RESOURCE_BINDINGS))
assert.equal(new Set(requested.map(key)).size, requested.length, "a workflow resource was selected twice")

const manifestPath = "package.json"
const installedPath = "src/convex/installed.ts"
const lockPath = "bun.lock"
const current = await Bun.file(manifestPath).json()
assert(typeof current.jive?.organization?.name === "string", "expected an organization package")
assert(current.dependencies?.[name] === undefined || current.dependencies[name] === version, "workflow package is already pinned to a different version")
const bindings = new Map(parseBindings(current.jive.organization.resources ?? []).map((binding) => [key(binding), binding]))
const source = await Bun.file(installedPath).text()
const subpath = name + "/workflows"
const alias = "workflow_" + createHash("sha256").update(name).digest("hex").slice(0, 16)
const importLine = 'import { workflows as ' + alias + ' } from "' + subpath + '"'
const spread = "  ..." + alias + ","
const array = /^(export const workflows(?:\s*:[^\n]+?)?\s*=\s*)\[/m
const installedAlready = new Bun.Transpiler({ loader: "ts" }).scanImports(source).some((item) => item.path === subpath)
if (installedAlready) assert(source.includes(importLine) && source.includes(spread), "workflow import already uses a different configuration")
else assert(array.test(source), "expected the organization template's exported workflow array")
const next = installedAlready ? source : importLine + "\n" + source.replace(" None yet.", "").replace(array,
  (open: string, prefix: string, offset: number, text: string) => prefix + "[\n" + spread + (text[offset + open.length] === "\n" ? "" : "\n"))
new Bun.Transpiler({ loader: "ts" }).transformSync(next)

function bun(args: string[]) {
  const result = Bun.spawnSync(["bun", ...args], { stdout: "inherit", stderr: "inherit" })
  assert.equal(result.exitCode, 0, "Bun command failed")
}
bun(["add", "--exact", "--lockfile-only", "--ignore-scripts", "--registry", "https://registry.npmjs.org", name + "@" + version])
const manifest = await Bun.file(manifestPath).json()
if (requested.length > 0) {
  for (const binding of requested) bindings.set(key(binding), binding)
  manifest.jive.organization.resources = [...bindings.values()]
  await Bun.write(manifestPath, JSON.stringify(manifest, null, 2) + "\n")
}
await Bun.write(installedPath, next)
const lock = Bun.JSONC.parse(await Bun.file(lockPath).text()) as { workspaces: Record<string, { dependencies: Record<string, string> }>; packages: Record<string, [string]> }
assert.equal(manifest.dependencies[name], version)
assert.equal(lock.workspaces[""].dependencies[name], version)
assert.equal(lock.packages[name][0], name + "@" + version)
const paths = [manifestPath, lockPath, installedPath]
const before = await Promise.all(paths.map((path) => Bun.file(path).text()))
bun(["install", "--frozen-lockfile", "--ignore-scripts", "--registry", "https://registry.npmjs.org"])
const packageRoot = join("node_modules", name)
const installed = await Bun.file(join(packageRoot, "package.json")).json()
assert.equal(installed.version, version)
assert(typeof installed.exports?.["./workflows"] === "string" && await Bun.file(join(packageRoot, installed.exports["./workflows"])).exists(), "the pinned package does not export its workflow definitions")
await mkdir(output, { recursive: true })
const files = []
for (const [index, path] of paths.entries()) {
  const contents = await Bun.file(path).text()
  assert.equal(contents, before[index], "the frozen install rewrote " + path)
  files.push({ path, contents: Buffer.from(contents).toString("base64") })
}
await Bun.write(join(output, "prepared.json"), JSON.stringify({ expectedHead: head, packageName: name, version, files }) + "\n")

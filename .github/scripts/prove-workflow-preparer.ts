import assert from "node:assert/strict"
import { createHash } from "node:crypto"
import { mkdtemp } from "node:fs/promises"
import { join } from "node:path"

assert(process.env.GITHUB_ACTIONS === "true" && process.env.GITHUB_REF_NAME === "jive-workflow-preparer-hosted-proof", "proof only runs on its non-deploying branch")
const root = await mkdtemp(join(process.env.RUNNER_TEMP!, "jive-workflow-preparer-"))
const source = join(root, "source")
const output = join(root, "artifact")
const head = process.env.GITHUB_SHA
assert(head && /^[a-f0-9]{40}$/.test(head), "expected the exact proof branch commit")
const name = "jive-agentic-workflow-skill-refinement"
const version = "0.1.2"
const env = { PATH: process.env.PATH, HOME: process.env.HOME, TMPDIR: root }
function run(args: string[], cwd = root, extra: Record<string, string> = {}) {
  const result = Bun.spawnSync(args, { cwd, env: { ...env, ...extra }, stdout: "inherit", stderr: "inherit" })
  assert.equal(result.exitCode, 0, "proof command failed")
}
run(["git", "init", "--quiet", source])
run(["git", "fetch", "--quiet", "--depth", "1", "https://github.com/jive-sh/jive-sh-organization.git", head], source)
run(["git", "checkout", "--quiet", "--detach", "FETCH_HEAD"], source)
run(["bun", join(import.meta.dir, "prepare-workflow.ts")], source, {
  SOURCE_SHA: head,
  WORKFLOW_PACKAGE: name,
  WORKFLOW_VERSION: version,
  PREPARED_DIR: output,
})
const receipt = await Bun.file(join(output, "prepared.json")).text()
const parsed = JSON.parse(receipt)
assert.equal(parsed.expectedHead, head)
assert.equal(parsed.packageName, name)
assert.equal(parsed.version, version)
assert.deepEqual(parsed.files.map((file: { path: string }) => file.path), ["package.json", "bun.lock", "src/convex/installed.ts"])
console.log("Verified prepared " + name + "@" + version + " for immutable source " + head + ". Receipt SHA256 " + createHash("sha256").update(receipt).digest("hex"))

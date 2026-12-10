import type { Workflow } from "@jive-sh/workflow-platform"
import { Option } from "effect"
import { computeCheck } from "jive-agentic-workflow-compute-check/workflows"
import { commandDocMaintenance, commandDocMaintenanceHourly } from "jive-agentic-workflow-command-doc-maintenance/workflows"
import { commentAnswering } from "jive-agentic-workflow-comment-answering/workflows"
import { skillRefinement, skillRefinementRetries } from "jive-agentic-workflow-skill-refinement/workflows"
import type { InstalledConnector } from "jive-abstract-organization/app/index.js"
import { convexIdentity } from "jive-connector-backend-host-convex"
import { digitalOceanIdentity } from "jive-connector-digitalocean"
import { cloudflareIdentity } from "jive-connector-domain-host-cloudflare"
import { githubIdentity } from "jive-connector-github"
import { githubIdentity as legacyGitHubIdentity } from "jive-connector-git-host-github"
import { npmIdentity } from "jive-connector-npm"
import { githubPagesIdentity } from "jive-connector-static-site-host-github-pages"
import { jiraIdentity } from "jive-connector-task-board-jira"
import manifest from "../../package.json"

/**
 * The Jive organization this server is, as `package.json` names it for the deploy (`jive.organization.name`): the name
 * its connectors keep its connections under, and the audience of every token for it.
 */
export const organization: string = manifest.jive.organization.name

/**
 * The workflows the organization runs, each a definition a workflow package exports from `<package>/workflows`. Both
 * `convex.config.ts` (their components) and `workflows.ts` (the functions over them) read this list, and each workflow
 * in it is installed once. The compute check proves the compute path: its step runs on a machine the launcher starts.
 * Comment answering answers the comments members leave on the workflows' diagrams (`comments.ts`).
 */
function fromInstalledPackage(definition: Workflow.WorkflowDefinition<any, any>, name: keyof typeof manifest.dependencies, repository: string) {
  // The installed package pins identify older definitions built before provenance was emitted.
  return { ...definition, package: Option.orElse(definition.package ?? Option.none(), () =>
    Option.some({ name, version: manifest.dependencies[name], repository })) }
}

export const workflows: ReadonlyArray<Workflow.WorkflowDefinition<any, any>> = [
  fromInstalledPackage(computeCheck, "jive-agentic-workflow-compute-check", "https://github.com/jive-sh/jive-agentic-workflow-compute-check"),
  fromInstalledPackage(commentAnswering, "jive-agentic-workflow-comment-answering", "https://github.com/jive-sh/jive-agentic-workflow-comment-answering"),
  fromInstalledPackage(skillRefinementRetries, "jive-agentic-workflow-skill-refinement", "https://github.com/jive-sh/jive-agentic-workflow-skill-refinement"),
  fromInstalledPackage(skillRefinement, "jive-agentic-workflow-skill-refinement", "https://github.com/jive-sh/jive-agentic-workflow-skill-refinement"),
  fromInstalledPackage(commandDocMaintenance, "jive-agentic-workflow-command-doc-maintenance", "https://github.com/jive-sh/jive-agentic-workflow-command-doc-maintenance"),
  fromInstalledPackage(commandDocMaintenanceHourly, "jive-agentic-workflow-command-doc-maintenance", "https://github.com/jive-sh/jive-agentic-workflow-command-doc-maintenance"),
]

/**
 * The connectors the organization installs, each a dependency in `package.json`: the name its component is mounted
 * under, the one Jive's server mounted it under, and the connector package's own identity (its system, its name and how a
 * person signs in).
 * `convex.config.ts` mounts each one's component under that name.
 */
export const connectors: ReadonlyArray<InstalledConnector> = [
  { mount: "gitHostGithub", identity: legacyGitHubIdentity },
  // The legacy GitHub sign-in asked for exactly the repo and read:org scopes, which cover all three of jive-connector-github's resource types.
  { mount: "github", identity: githubIdentity, requestedResources: true, movesFrom: [{ mount: "gitHostGithub", covers: [
    { provider: "git-host", resourceType: "organization" },
    { provider: "git-host", resourceType: "repository" },
    { provider: "static-site-host", resourceType: "site" },
  ] }] },
  { mount: "packageRegistryNpm", identity: npmIdentity, requestedResources: true },
  { mount: "staticSiteHostGithubPages", identity: githubPagesIdentity },
  { mount: "backendHostConvex", identity: convexIdentity },
  { mount: "taskBoardJira", identity: jiraIdentity },
  { mount: "domainHostCloudflare", identity: cloudflareIdentity },
  { mount: "computeDigitalOcean", identity: digitalOceanIdentity, requestedResources: true },
]

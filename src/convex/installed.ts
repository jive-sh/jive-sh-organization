import type { Workflow } from "@jive-sh/workflow-platform"
import { computeCheck } from "@jive-sh/workflow-platform/worker/compute-check.js"
import { commandDocMaintenance, commandDocMaintenanceHourly } from "jive-agentic-workflow-command-doc-maintenance/workflows"
import { commentAnswering } from "jive-agentic-workflow-comment-answering/workflows"
import { skillRefinement, skillRefinementRetries } from "jive-agentic-workflow-skill-refinement/workflows"
import type { InstalledConnector } from "jive-abstract-organization/app/index.js"
import { convexIdentity } from "jive-connector-backend-host-convex"
import { digitalOceanIdentity } from "jive-connector-compute-digitalocean"
import { cloudflareIdentity } from "jive-connector-domain-host-cloudflare"
import { githubIdentity } from "jive-connector-github"
import { githubIdentity as legacyGitHubIdentity } from "jive-connector-git-host-github"
import { npmIdentity } from "jive-connector-package-registry-npm"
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
export const workflows: ReadonlyArray<Workflow.WorkflowDefinition<any, any>> = [computeCheck, commentAnswering, skillRefinementRetries, skillRefinement, commandDocMaintenance, commandDocMaintenanceHourly]

/**
 * The connectors the organization installs, each a dependency in `package.json`: the name its component is mounted
 * under, the one Jive's server mounted it under, and the connector package's own identity (its system, its name and how a
 * person signs in).
 * `convex.config.ts` mounts each one's component under that name.
 */
export const connectors: ReadonlyArray<InstalledConnector> = [
  { mount: "gitHostGithub", identity: legacyGitHubIdentity },
  { mount: "github", identity: githubIdentity, requestedResources: true },
  { mount: "packageRegistryNpm", identity: npmIdentity },
  { mount: "staticSiteHostGithubPages", identity: githubPagesIdentity },
  { mount: "backendHostConvex", identity: convexIdentity },
  { mount: "taskBoardJira", identity: jiraIdentity },
  { mount: "domainHostCloudflare", identity: cloudflareIdentity },
  { mount: "computeDigitalOcean", identity: digitalOceanIdentity },
]

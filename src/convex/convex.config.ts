import { defineApp } from "convex/server"
import workflowPlatform from "@jive-sh/workflow-platform/component/convex.config.js"
import { connectorAppEnv, installConnectors, installWorkflows } from "jive-abstract-organization/app/index.js"
import backendHostConvex from "jive-connector-backend-host-convex/convex.config.js"
import computeDigitalOcean from "jive-connector-compute-digitalocean/convex.config.js"
import domainHostCloudflare from "jive-connector-domain-host-cloudflare/convex.config.js"
import github from "jive-connector-github/convex.config.js"
import gitHostGithub from "jive-connector-git-host-github/convex.config.js"
import packageRegistryNpm from "jive-connector-package-registry-npm/convex.config.js"
import staticSiteHostGithubPages from "jive-connector-static-site-host-github-pages/convex.config.js"
import taskBoardJira from "jive-connector-task-board-jira/convex.config.js"
import { connectors, workflows } from "./installed"

/**
 * The organization's Convex app, its server, hosted by Jive (managed) or self-hosted. It installs the workflow
 * platform's component once for each workflow in `installed.ts`, under the workflow's name, and each connector in
 * `installed.ts` under its mount name, sealing under this server's own `CONNECTION_KEY`, with the environment Jive's
 * server gave the same component, except Jira's and Convex's OAuth clients.
 */
const app = defineApp({ env: connectorAppEnv })
installWorkflows({ app, component: workflowPlatform, workflows })
installConnectors({
  app,
  installed: connectors,
  components: {
    gitHostGithub: { component: gitHostGithub, env: { REQUIRE_ACCOUNT_ACTIVATION: "true" } },
    github: { component: github, env: { REQUIRE_ACCOUNT_ACTIVATION: "true" } },
    packageRegistryNpm: { component: packageRegistryNpm, env: { NPM_REGISTRY_URL: app.env.NPM_REGISTRY_URL, REQUIRE_ACCOUNT_ACTIVATION: "true" } },
    staticSiteHostGithubPages: { component: staticSiteHostGithubPages, env: { REQUIRE_ACCOUNT_ACTIVATION: "true" } },
    // Mounted with no OAuth client: where their client secrets live is an open decision, so neither signs in yet.
    backendHostConvex: { component: backendHostConvex },
    taskBoardJira: { component: taskBoardJira, env: { REQUIRE_ACCOUNT_ACTIVATION: "true" } },
    domainHostCloudflare: { component: domainHostCloudflare },
    computeDigitalOcean: { component: computeDigitalOcean, env: { WORKER_REPORT_URL: app.env.WORKER_REPORT_URL } },
  },
})

export default app

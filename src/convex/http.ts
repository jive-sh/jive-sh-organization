import { componentsGeneric, httpRouter } from "convex/server"
import { computeFunctions, connectorFunctions, installCiHttp, lockCallback, PAGES_UPLOAD_PATH, pipelineSiteFunctions } from "jive-abstract-organization/app/index.js"
import manifest from "../../package.json"
import { connectors, organization } from "./installed"
import { repositoryAccounts } from "./repositoryAccounts"

/** The worker report route: each DigitalOcean worker posts its result here once, with its one-time secret. */
const compute = computeFunctions({ organization, mount: "computeDigitalOcean", system: "digitalocean", components: componentsGeneric() })
const http = httpRouter()
http.route({ path: compute.workerReportPath, method: "POST", handler: compute.workerReport })
const api = connectorFunctions({ organization, installed: connectors, components: componentsGeneric(), repositoryAccounts,
  npmProvisionOnUnprotectedRef: manifest.jive.organization.npmProvisionOnUnprotectedRef })
const pages = pipelineSiteFunctions({ organization, mount: "staticSiteHostGithubPages", components: componentsGeneric(), module: "pipelineSites", repositoryAccounts })
installCiHttp(http, { organization, observeJob: repositoryAccounts.observeJob, operations: { ...api.ci, ...compute.ci, ...pages.ci }, lockPreparation: lockCallback("dependencies") })
http.route({ path: PAGES_UPLOAD_PATH, method: "POST", handler: pages.upload })
export default http

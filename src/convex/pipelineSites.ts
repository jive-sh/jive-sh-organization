import { componentsGeneric } from "convex/server"
import { pipelineSiteFunctions } from "jive-abstract-organization/app/index.js"
import { organization } from "./installed"
import { repositoryAccounts } from "./repositoryAccounts"

/**
 * Publishing a jive-sh repository's site from its own deploy job, through the CI gate and the organization's GitHub
 * Pages connection: `archiveUploadUrl`, `publish` and `publication`, each for the job's own repository only.
 */
export const { archiveUploadUrl, publish, publication, archiveSize, reserveArchive, beginArchive, completeArchive, claimArchive, expireArchive, disposeArchive } = pipelineSiteFunctions({
  organization, mount: "staticSiteHostGithubPages", components: componentsGeneric(), module: "pipelineSites", repositoryAccounts,
})

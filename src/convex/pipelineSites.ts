import { componentsGeneric } from "convex/server"
import { pipelineSiteFunctions } from "jive-abstract-organization/app/index.js"
import { organization } from "./installed"
import { repositoryAccounts } from "./repositoryAccounts"

/** The signed CI routes and their archive functions share the same GitHub account selection. */
export const pages = pipelineSiteFunctions({
  organization, mount: "github", repositoryDeploy: true,
  components: componentsGeneric(), module: "pipelineSites", repositoryAccounts,
})

export const { archiveUploadUrl, publish, publication, archiveSize, reserveArchive, beginArchive, completeArchive, claimArchive, expireArchive, disposeArchive, recordPublication, hasPublication, expirePublication } = pages

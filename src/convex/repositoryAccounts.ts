import { componentsGeneric } from "convex/server"
import { repositoryAccountFunctions } from "jive-abstract-organization/app/index.js"
import { connectors, organization } from "./installed"

export const repositoryAccounts = repositoryAccountFunctions({
  organization, installed: connectors, components: componentsGeneric(),
  module: "repositoryAccounts", additionalAccountMounts: ["gitHostGithub", "staticSiteHostGithubPages", "github"],
})

export const { ensure, observe, reconcile, reassign } = repositoryAccounts

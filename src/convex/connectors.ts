import { componentsGeneric } from "convex/server"
import { connectorFunctions } from "jive-abstract-organization/app/index.js"
import { npmBlob } from "jive-connector-package-registry-npm"
import { connectors, organization } from "./installed"
import { repositoryAccounts } from "./repositoryAccounts"

/**
 * The functions over the organization's connectors. `connections` (the organization's own inventory),
 * `serverEnvironment`, `connectFromVariable` and `sealForImport` are internal. `call`, `issue` and `allow` are public,
 * for a job the CI gate lets in (`auth.config.ts`) or a person Jive signed a token for, and each connector checks the
 * caller's grant before it acts; `caller` says who the server takes the caller for, which the deploy checks with its
 * own job's token. `groups`, `startSignIn` and `pollSignIn` are the app's Connectors flow, for the organization's people.
 *
 * The deploy connects npm from the `NPM_TOKEN` Jive's server hands its deploy job (`jive.organization.connect`): a token
 * the organization's other pipelines use too, so Jive never ends it at npm (`endable: false`).
 */
export const { connections, serverEnvironment, call, issue, allow, caller, connectFromVariable, sealForImport, groups, startSignIn, pollSignIn, disconnect, signInDiagnostics } = connectorFunctions({
  organization,
  installed: connectors,
  repositoryAccounts,
  signInDiagnosticMounts: ["staticSiteHostGithubPages"],
  installBlocked: "Lockfile preparation is disabled for this organization.",
  components: componentsGeneric(),
  signInOf: { packageRegistryNpm: (token) => npmBlob({ token, endable: false }) },
})

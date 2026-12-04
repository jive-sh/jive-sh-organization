import { defineSchema } from "convex/server"
import { dependencyTables, pipelineArchiveTables, repositoryAccountTables, resourceTables } from "jive-abstract-organization/app/index.js"
import { npmTrustPrivateTargets } from "./npmTrustSchema"

/** The organization's connections, and what each resource its workflows declare is bound to. */
export default defineSchema({ ...repositoryAccountTables, ...resourceTables, ...dependencyTables, ...pipelineArchiveTables, npmTrustPrivateTargets })

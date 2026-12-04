import { defineSchema } from "convex/server"
import { computeLauncherTables, dependencyTables, pipelineArchiveTables, repositoryAccountTables, resourceTables, workerTables } from "jive-abstract-organization/app/index.js"
import { npmTrustPrivateTargets } from "./npmTrustSchema"

/** The organization's connections, what each resource its workflows declare is bound to, its workers' runs and files, and the machines its launcher started. */
export default defineSchema({ ...repositoryAccountTables, ...resourceTables, ...dependencyTables, ...pipelineArchiveTables, npmTrustPrivateTargets, ...workerTables, ...computeLauncherTables })

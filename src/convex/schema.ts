import { defineSchema } from "convex/server"
import { commentTables, computeLauncherTables, dependencyTables, pipelineArchiveTables, proposalTables, repositoryAccountTables, resourceTables, spendingLimitTables, workerTables } from "jive-abstract-organization/app/index.js"
import { npmTrustPrivateTargets } from "./npmTrustSchema"

/** The organization's connections, what each resource its workflows declare is bound to, its workers' runs and files, and the machines its launcher started, and the proposed versions of its workflows, and the comments on its workflow diagrams, and its spending limit. */
export default defineSchema({ ...repositoryAccountTables, ...resourceTables, ...dependencyTables, ...pipelineArchiveTables, npmTrustPrivateTargets, ...workerTables, ...computeLauncherTables, ...proposalTables, ...commentTables, ...spendingLimitTables })

import { defineSchema } from "convex/server"
import { commentTables, computeLauncherTables, connectionMoveTables, dependencyTables, pipelineArchiveTables, pipelinePublicationTables, proposalTables, repositoryAccountTables, resourceTables, spendingLimitTables, workerTables, workflowAdmissionTables } from "jive-abstract-organization/app/index.js"
import { npmTrustPrivateTargets } from "./npmTrustSchema"

/** Connections, workflow resources, worker records, compute machines, proposals, comments, and workflow controls. */
export default defineSchema({ ...repositoryAccountTables, ...resourceTables, ...connectionMoveTables, ...dependencyTables, ...pipelineArchiveTables, ...pipelinePublicationTables, npmTrustPrivateTargets, ...workerTables, ...computeLauncherTables, ...proposalTables, ...commentTables, ...spendingLimitTables, ...workflowAdmissionTables })

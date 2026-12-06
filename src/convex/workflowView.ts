import { componentsGeneric } from "convex/server"
import { workflowViewFunctions } from "jive-abstract-organization/app/index.js"
import { organization, workflows } from "./installed"

/**
 * What a member of the organization sees of its workflows, read with the token Jive's server signs for them: the
 * installed workflows with their counts (`list`), and the reads the workflow platform's dashboard makes, under its own
 * names, so the Jive app hands this module's references to the dashboard as they are. No one else reads any of it.
 */
export const { list, workflow, counts, tasksAt, stepStats, stepRuns, task } = workflowViewFunctions({ organization, workflows, components: componentsGeneric() })

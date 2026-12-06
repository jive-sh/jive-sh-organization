import { componentsGeneric } from "convex/server"
import { workflowFunctions } from "jive-abstract-organization/app/index.js"
import { connectors, organization, workflows } from "./installed"

/**
 * The functions over the organization's workflows: registering them, giving out their work, binding their resources to
 * its connectors' connections and reading them. Each deploy runs `register` after its push. Every one is internal, so
 * only the deployment's own key reaches it.
 */
export const {
  register,
  remove,
  setBudgets,
  bindResource,
  unbindResource,
  unboundResources,
  resourceRequirements,
  createTask,
  moveToFront,
  requeueTask,
  setTaskFields,
  task,
  counts,
  installedWorkflows,
  tasksAt,
  stepStats,
  workflow,
  budgets,
  take,
  complete,
  findTasks,
  prune,
  stepRuns,
  fail,
  heartbeat,
  startSubWorkflowTasks,
  subWorkflowTaskEnded,
  sweepSubWorkflowTasks,
} = workflowFunctions({ workflows, components: componentsGeneric(), connectors: { organization, installed: connectors } })

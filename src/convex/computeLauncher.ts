import { componentsGeneric } from "convex/server"
import { computeLauncherFunctions } from "jive-abstract-organization/app/index.js"
import manifest from "../../package.json"
import { connectors, organization } from "./installed"
import { workflows } from "./installedWorkflows"

/** The packages a machine installs to run a workflow from `@jive-sh/workflow-platform`: the versions this server runs. */
const platformPackages = [
  `@jive-sh/workflow-platform@${manifest.dependencies["@jive-sh/workflow-platform"]}`,
  `convex@${manifest.dependencies.convex}`,
  `effect@${manifest.dependencies.effect}`,
]

/**
 * The compute launcher: machines on the organization's DigitalOcean connection for the workflow steps that declare a
 * compute worker resource. `launch` runs every minute (`crons.ts`); `check` and `worker` are for checking the connection.
 * Each workflow's machines are set here, so this repository decides what its workflows may cost.
 */
export const { launch, check, worker, plans, computeConnections, liveFor, launched, grantedWorkers, recordStart, recordRunning, recordEnd } = computeLauncherFunctions({
  organization,
  module: "computeLauncher",
  mount: "computeDigitalOcean",
  workerModule: "workers",
  workflows,
  machines: {
    // The compute check: one small machine at a time, for at most ten minutes each.
    computeCheck: {
      machines: {
        install: [...platformPackages, `jive-agentic-workflow-compute-check@${manifest.dependencies["jive-agentic-workflow-compute-check"]}`],
        module: "jive-agentic-workflow-compute-check/workflows",
        cpus: 1,
        memoryGib: 1,
        timeoutSeconds: 600,
        network: { kind: "internet" },
        most: 1,
      },
    },
  },
  connectors: { organization, installed: connectors },
  components: componentsGeneric(),
})

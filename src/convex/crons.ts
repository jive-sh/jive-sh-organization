import { cronJobs, makeFunctionReference } from "convex/server"

/** The compute launcher's turn: start machines for queued compute steps, note the ones that ended, remove idle ones. */
const crons = cronJobs()
crons.interval("compute launcher", { minutes: 1 }, makeFunctionReference<"action">("computeLauncher:launch") as any, {})
export default crons

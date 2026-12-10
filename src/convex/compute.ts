import { componentsGeneric } from "convex/server"
import { computeFunctions } from "jive-abstract-organization/app/index.js"
import { organization } from "./organization"

/**
 * Running DigitalOcean workers and volumes through the organization's DigitalOcean connection, for a job the CI gate
 * lets in or a person Jive signed a token for, each as its own holder: `allow` (an owner's grants), `run`, `get`,
 * `remove`, `createVolume` and `removeVolume`. The worker report route is in `http.ts`.
 */
export const { allow, run, get, remove, createVolume, removeVolume } = computeFunctions({
  organization, mount: "computeDigitalOcean", system: "digitalocean", components: componentsGeneric(),
})

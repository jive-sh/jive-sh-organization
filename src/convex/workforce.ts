import { internalActionGeneric } from "convex/server"

/**
 * The organization's workforce: the workflows it runs. It runs none, so there is nothing for anyone to call, and this
 * server has no public function. 0.1.0 exported every workforce function as a public one, which answered anyone.
 *
 * `register` is what each deploy runs after its push. It is internal, so only the deploy's own key reaches it, and with
 * no workflow it has nothing to register.
 */
export const register = internalActionGeneric({
  args: {},
  handler: async () => null,
})

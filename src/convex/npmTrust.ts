import {
  actionGeneric, componentsGeneric, internalMutationGeneric, internalQueryGeneric, makeFunctionReference, queryGeneric,
  type FunctionReference, type GenericDataModel, type GenericQueryCtx,
} from "convex/server"
import { v } from "convex/values"
import { callerOf, GITHUB_OWNER_ID_VARIABLE, pipelineIdentitiesOf } from "jive-abstract-organization/app/index.js"
import { connectors, organization } from "./installed"
import { repositoryAccounts } from "./repositoryAccounts"
import audited from "./npmTrustTargets.json"
import { npmTrustTarget as target } from "./npmTrustSchema"

const mount = "packageRegistryNpm"
const publicPrefix = mount + ":"
const workflowFile = "pipeline.yml"
type Target = typeof target.type
const firstReleaseTarget: Target = {
  packageName: "jive-connector-backend-host-cloudflare",
  repositoryId: "1488629084",
  repository: { owner: "jive-sh", name: "jive-connector-backend-host-cloudflare" },
  environment: "latest",
}
const firstReleaseRepo = `${firstReleaseTarget.repository.owner}/${firstReleaseTarget.repository.name}`
const row = v.object({ ...target.fields, verified: v.boolean() })
type Row = typeof row.type
type Identity = { organization: string; owner: string; connection: string }
type ApprovalIdentity = Identity & { firstRelease?: true }
type Reply =
  | { status: "waiting"; requestId: string; url: string; account: string; count: number; pollAfterMs: number; rpId?: string; passkeyId?: string }
  | { status: "working"; requestId: string; account: string; count: number; pollAfterMs: number }
  | { status: "done" }
  | { status: "refused"; reason: string }

const npm = componentsGeneric()[mount] as unknown as {
  connection: { forOrganization: FunctionReference<"query", "internal", { organization: string }, { connection: string }[]> }
  trustData: {
    targets: FunctionReference<"query", "internal", { organization: string; connection: string; targets: Target[] }, Row[]>
    ensureAuditedGrants: FunctionReference<"mutation", "internal", { organization: string; connection: string; targets: Target[] }, number>
  }
  trustSetup: {
    start: FunctionReference<"action", "internal", ApprovalIdentity & { targets: Target[] }, Reply>
    poll: FunctionReference<"action", "internal", ApprovalIdentity & { requestId: string; permitted: Target[] }, Reply>
    cancel: FunctionReference<"action", "internal", ApprovalIdentity & { requestId: string }, boolean>
  }
}

const pipelineIdentities = pipelineIdentitiesOf(connectors)

async function ownerOf(ctx: { auth: { getUserIdentity(): Promise<Record<string, unknown> | null> } }) {
  const answer = callerOf(await ctx.auth.getUserIdentity(), { organization, githubOwnerId: process.env[GITHUB_OWNER_ID_VARIABLE], now: Date.now(), pipelineIdentities })
  return answer.status === "allowed" && answer.caller.kind === "person" && answer.caller.role === "owner" ? answer.caller.account : null
}

async function candidates(ctx: GenericQueryCtx<GenericDataModel>, connection: string): Promise<Row[]> {
  const accounts = await ctx.runQuery(npm.connection.forOrganization, { organization })
  if (!accounts.some((account) => account.connection === connection)) return []
  const observed = await repositoryAccounts.list(ctx, mount)
  const privateTargets = (await ctx.db.query("npmTrustPrivateTargets").collect())
    .map(({ packageName, repositoryId, repository, environment }) => ({ packageName, repositoryId, repository, environment } as Target))
  const targets = [...audited, ...privateTargets].filter(({ repository, repositoryId }) => {
    const live = observed.find(({ id }) => id === repositoryId)
    if (live !== undefined && live.name.toLowerCase() !== `${repository.owner}/${repository.name}`.toLowerCase()) return false
    return live?.connectionId === publicPrefix + connection || (live?.connectionId == null && accounts.length === 1)
  })
  return ctx.runQuery(npm.trustData.targets, { organization, connection, targets })
}

const preferences = makeFunctionReference<"query", { connection: string }, Row[]>("npmTrust:eligible")
export const eligible = internalQueryGeneric({
  args: { connection: v.string() },
  returns: v.array(row),
  handler: (ctx, { connection }) => candidates(ctx, connection),
})

export const list = queryGeneric({
  args: {},
  handler: async (ctx) => {
    if (await ownerOf(ctx) === null) return {}
    const accounts = await ctx.runQuery(npm.connection.forOrganization, { organization })
    const lists = await Promise.all(accounts.map(async ({ connection }) => [publicPrefix + connection,
      (await candidates(ctx, connection)).map(({ packageName, repository, environment, verified }) =>
        ({ packageName, repository: `${repository.owner}/${repository.name}`, workflowFile, environment, verified }))
        .sort((a, b) => a.packageName.localeCompare(b.packageName))] as const))
    return Object.fromEntries(lists)
  },
})

/** Deploy-time enrolment of the approved publisher migration. Existing grants are preserved. */
export const syncApprovedGrants = internalMutationGeneric({
  args: { privateTargets: v.array(target) },
  handler: async (ctx, { privateTargets }) => {
    if (privateTargets.length > 50 || privateTargets.some(({ repository, environment }) =>
      repository.owner !== "jive-sh" || environment !== "latest")) throw new Error("A private npm trust target is outside the migration.")
    const accounts = await ctx.runQuery(npm.connection.forOrganization, { organization })
    if (accounts.length !== 1) throw new Error("The migration requires one connected npm account.")
    const { connection } = accounts[0]!
    const observed = await repositoryAccounts.list(ctx, mount)
    const targets = [...audited, ...privateTargets]
    if (targets.some(({ repository, repositoryId }) => {
      const live = observed.find(({ id }) => id === repositoryId)
      return live !== undefined && (live.name.toLowerCase() !== `${repository.owner}/${repository.name}`.toLowerCase() ||
        (live.connectionId !== null && live.connectionId !== publicPrefix + connection))
    })) throw new Error("An audited repository's binding changed.")
    const added = await ctx.runMutation(npm.trustData.ensureAuditedGrants, { organization, connection, targets })
    for (const target of privateTargets) {
      const previous = await ctx.db.query("npmTrustPrivateTargets").withIndex("by_package", (q) => q.eq("packageName", target.packageName)).unique()
      if (previous === null) await ctx.db.insert("npmTrustPrivateTargets", target)
      else if (previous.repositoryId !== target.repositoryId || previous.repository.name !== target.repository.name ||
        previous.repository.owner !== target.repository.owner || previous.environment !== target.environment) {
        throw new Error("A private npm trust target's binding changed.")
      }
    }
    return { packages: targets.length, added }
  },
})

async function identity(ctx: Parameters<typeof ownerOf>[0], connectionId: string): Promise<Identity | null> {
  const owner = await ownerOf(ctx)
  return owner === null || !connectionId.startsWith(publicPrefix)
    ? null : { owner, organization, connection: connectionId.slice(publicPrefix.length) }
}

const refused: Reply = { status: "refused", reason: "Only an organization owner may manage npm trusted publishing." }
function tuple({ verified: _verified, ...target }: Row): Target { return target }

export const start = actionGeneric({
  args: { connectionId: v.string() },
  handler: async (ctx, { connectionId }): Promise<Reply> => {
    const scoped = await identity(ctx, connectionId)
    if (scoped === null) return refused
    const targets = (await ctx.runQuery(preferences, { connection: scoped.connection })).filter(({ verified }) => !verified).map(tuple)
    return targets.length === 0 ? { status: "done" } : ctx.runAction(npm.trustSetup.start, { ...scoped, targets })
  },
})

export const poll = actionGeneric({
  args: { connectionId: v.string(), requestId: v.string() },
  handler: async (ctx, { connectionId, requestId }): Promise<Reply> => {
    const scoped = await identity(ctx, connectionId)
    if (scoped === null) return refused
    const permitted = (await ctx.runQuery(preferences, { connection: scoped.connection })).map(tuple)
    return ctx.runAction(npm.trustSetup.poll, { ...scoped, requestId, permitted })
  },
})

export const cancel = actionGeneric({
  args: { connectionId: v.string(), requestId: v.string() },
  handler: async (ctx, { connectionId, requestId }): Promise<boolean> => {
    const scoped = await identity(ctx, connectionId)
    return scoped !== null && ctx.runAction(npm.trustSetup.cancel, { ...scoped, requestId })
  },
})

const firstReleaseConnection = async (ctx: GenericQueryCtx<GenericDataModel>, connection: string) => {
  const attached = await ctx.runQuery(npm.connection.forOrganization, { organization })
  if (!attached.some((account) => account.connection === connection)) return false
  const observed = await repositoryAccounts.list(ctx, mount)
  const repo = observed.find(({ id }) => id === firstReleaseTarget.repositoryId)
  if (repo !== undefined && repo.name !== firstReleaseRepo) return false
  return repo?.connectionId == null ? attached.length === 1 : repo.connectionId === publicPrefix + connection
}

const firstReleaseConnectionRef = makeFunctionReference<"query", { connection: string }, boolean>("npmTrust:firstReleaseEligible")
export const firstReleaseEligible = internalQueryGeneric({
  args: { connection: v.string() },
  handler: (ctx, { connection }) => firstReleaseConnection(ctx, connection),
})

/** This pilot's target and approval request are independent of the publisher migration batch. */
export const firstRelease = queryGeneric({
  args: { connectionId: v.string() },
  handler: async (ctx, { connectionId }) => {
    const scoped = await identity(ctx, connectionId)
    if (scoped === null || !await firstReleaseConnection(ctx, scoped.connection)) return null
    const [record] = await ctx.runQuery(npm.trustData.targets, { organization, connection: scoped.connection, targets: [firstReleaseTarget] })
    return { packageName: firstReleaseTarget.packageName, verified: record?.verified ?? false }
  },
})

export const startFirstRelease = actionGeneric({
  args: { connectionId: v.string() },
  handler: async (ctx, { connectionId }): Promise<Reply> => {
    const scoped = await identity(ctx, connectionId)
    if (scoped === null) return refused
    if (!await ctx.runQuery(firstReleaseConnectionRef, { connection: scoped.connection }) ||
        await repositoryAccounts.resolve(ctx, mount, { id: firstReleaseTarget.repositoryId, name: firstReleaseRepo }) !== scoped.connection) {
      return { status: "refused", reason: "The repository's npm account changed." }
    }
    const targets = [firstReleaseTarget]
    await ctx.runMutation(npm.trustData.ensureAuditedGrants, { organization, connection: scoped.connection, targets })
    const [record] = await ctx.runQuery(npm.trustData.targets, { organization, connection: scoped.connection, targets })
    return record?.verified ? { status: "done" } : ctx.runAction(npm.trustSetup.start, { ...scoped, firstRelease: true, targets })
  },
})

export const pollFirstRelease = actionGeneric({
  args: { connectionId: v.string(), requestId: v.string() },
  handler: async (ctx, { connectionId, requestId }): Promise<Reply> => {
    const scoped = await identity(ctx, connectionId)
    if (scoped === null) return refused
    const permitted = await ctx.runQuery(firstReleaseConnectionRef, { connection: scoped.connection }) ? [firstReleaseTarget] : []
    return ctx.runAction(npm.trustSetup.poll, { ...scoped, requestId, firstRelease: true, permitted })
  },
})

export const cancelFirstRelease = actionGeneric({
  args: { connectionId: v.string(), requestId: v.string() },
  handler: async (ctx, { connectionId, requestId }): Promise<boolean> => {
    const scoped = await identity(ctx, connectionId)
    return scoped !== null && ctx.runAction(npm.trustSetup.cancel, { ...scoped, requestId, firstRelease: true })
  },
})

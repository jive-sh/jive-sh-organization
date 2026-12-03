/** The deployment repository is public. Resolve its exact head without handling the pinned account's credential. */
export async function sourceHead(repository: {
  readonly id: string
  readonly immutableId: string
  readonly ownerImmutableId: string
  readonly branch: string
}): Promise<string | null> {
  const api = "https://api.github.com"
  const options = {
    headers: { Accept: "application/vnd.github+json", "User-Agent": "Jive organization" },
    redirect: "error" as const,
    signal: AbortSignal.timeout(10_000),
  }
  try {
    const metadata = await fetch(`${api}/repositories/${repository.immutableId}`, options)
    if (!metadata.ok) return null
    const found = await metadata.json() as { id: number; owner: { id: number }; full_name: string; default_branch: string; private: boolean }
    if (String(found.id) !== repository.immutableId || String(found.owner.id) !== repository.ownerImmutableId ||
        found.full_name.toLowerCase() !== repository.id || found.default_branch !== repository.branch || found.private) return null
    const ref = await fetch(`${api}/repos/${repository.id}/git/ref/heads/${encodeURIComponent(repository.branch)}`, options)
    if (!ref.ok) return null
    const { object } = await ref.json() as { object: { type: string; sha: string } }
    return object.type === "commit" && /^[0-9a-f]{40}$/.test(object.sha) ? object.sha : null
  } catch {
    return null
  }
}

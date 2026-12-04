# jive-sh-organization

The organization `jive-sh` on Jive: its Convex server, made with `jive create organization` from
[jive-abstract-organization](https://github.com/jive-sh/jive-abstract-organization). Jive hosts the server (managed),
or the organization runs it (self-hosted), as the organization chose when it was created on Jive.

- `src/convex/` is the Convex app. `installed.ts` lists what the organization installs:
  - its workflows: none yet. `convex.config.ts` installs the workflow platform's component once for each, under the
    workflow's name, and `workflows.ts` makes the internal functions over them;
  - its seven connectors, each a dependency in `package.json`, mounted in `convex.config.ts` under the names Jive's
    server used: `gitHostGithub`, `packageRegistryNpm`, `staticSiteHostGithubPages`, `backendHostConvex`,
    `taskBoardJira`, `domainHostCloudflare` and `computeDigitalOcean`. Each seals its connections under this server's
    own `CONNECTION_KEY`, kept for the organization name `jive-sh`. Jira's and Convex's are mounted with no OAuth
    client, so neither signs in yet.
- `connectors.ts` holds the organization's connection inventory (`connectors:connections`) and the functions a job of
  one of jive-sh's repositories, or a person Jive signed a token for, calls on its connectors (`connectors:call`,
  `connectors:issue`, an owner's `connectors:allow`). `compute.ts` runs DigitalOcean workers and volumes (`compute:run`,
  `get`, `remove`, `createVolume`, `removeVolume`, an owner's `allow`), and `http.ts` takes each worker's report at
  `/connectors/compute/digitalocean/worker-report`. `pipelineSites.ts` publishes a repository's site from its own deploy
  job (`archiveUploadUrl`, `publish`, `publication`).
- `auth.config.ts` is the CI gate: it trusts GitHub Actions ID tokens for `jive-organization:jive-sh` and Jive's tokens
  for the same audience, and the abstract lets in only a deploy job of Jive's shared pipeline on `main` of a repository
  of jive-sh's GitHub owner, after a push or a manual run.
- `jive.organization.name` in `package.json` names the Jive organization whose server this app is deployed to. Its
  deploy job gets the server's address and key from Jive, so the repository holds no secret for it. The deploy gives
  the server its `CONNECTION_KEY` once, sets the gate's GitHub owner from its own job, and checks that the gate
  lets its own job in. The npm account remains connected in this deployment across deploys. At
  `/ci/package-registry/provision`, a release uses the repository's pinned npm connection and existing publish grant.
  The manifest's `npmProvisionOnUnprotectedRef` permits jive-sh repositories without branch protection to use this
  operation from the signed shared deploy workflow on `main`.

## Tests

`bun test test` runs against the anonymous local deployment `convex dev` writes to `.env.local`, and refuses any other.
Start one with `CONVEX_AGENT_MODE=anonymous bunx convex dev` first. The test pushes the app to that local backend the way
the deploy pushes to a self-hosted server, then checks that no one without its key can call any internal function, and
that the public ones refuse a caller with no token.

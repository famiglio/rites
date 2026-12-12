---
id: containers
title: Containers
summary: Images are built in stages from a pinned base, hold only what runs, run as a normal user, and never hold a secret.
prefix: CT
labels: [containers, security]
skills: [create-dockerfile]
status: draft
---

# Containers

## Decision

Images are built from a multi-stage `Dockerfile`: the first stage builds,
and the last one holds only the runtime, the production dependencies and the
build output. The base image is pinned, the layers are ordered for the cache,
the process runs as a normal user in the exec form, and a strict
`.dockerignore` keeps the repository, secrets and local files out of the
build.

## Why

A small image starts faster, downloads faster, and has fewer packages with
known vulnerabilities. Build tools and source code in the final image add
weight and attack surface for nothing. An unpinned base changes under the
same tag, so the same `Dockerfile` builds a different image tomorrow. A
process that runs as root turns any escape into control of the host. Anyone
who can pull an image can read every `ENV`, `ARG` and copied file in it, so a
secret in an image is a published secret.

## Requirements

### Building

- **CT-1** (must) Build in one stage, and copy only the runtime files to a
  final stage, so build tools, development dependencies and the source never
  ship.
- **CT-2** (must) Pin the base image to an immutable digest. Never use
  `latest` or an unqualified mutable tag.
- **CT-3** (should) Copy the manifests and the lock file, install, then copy
  the source, so the installed dependencies stay cached.
- **CT-4** (must) Install with the lock file frozen (DP-2), and with the
  package manager version of the project.
- **CT-5** (must) Keep a strict `.dockerignore` with at least `.git`,
  `node_modules`, build output, tests, `.env`, `.env.*` and logs.

### Running

- **CT-6** (must) Run the process as a normal user, such as `USER node` or a
  numeric UID, and give it the files it writes with `COPY --chown`.
- **CT-7** (must not) Put secrets in `ENV`, `ARG` or a copied `.env` file.
  Pass them when the container starts, or use `RUN --mount=type=secret` at
  build time (SC-1).
- **CT-8** (must) Start the process with the exec form,
  `CMD ["node", "dist/index.js"]`, so it receives `SIGTERM` and stops
  cleanly.
- **CT-9** (should) Check the `Dockerfile` with Hadolint, and the image with
  Trivy, for high and critical vulnerabilities.

## Adopt it

- Let Renovate update the pinned base images, as the
  [dependencies](./dependencies.md) standard says.
- Pass the runtime configuration as environment variables, as the
  [runtime configuration](./runtime-configuration.md) standard says.
- Node.js 25 and later do not ship corepack: install the pnpm version of
  `packageManager` in the build stage.
- Agents follow the same steps as people, with the `create-dockerfile`
  skill.

## Examples

Resolve the immutable digest for the target base image before building (for example with `docker buildx imagetools inspect node:26-slim --format '{{json .Manifest.Digest}}'`), and replace `<64-character-image-digest>` in both `FROM` lines:

```dockerfile
# syntax=docker/dockerfile:1
FROM node:26-slim@sha256:<64-character-image-digest> AS builder
WORKDIR /app
RUN npm install --global pnpm@12.26.0
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile
COPY tsconfig*.json ./
COPY src ./src
RUN pnpm run build && pnpm prune --prod

FROM node:26-slim@sha256:<64-character-image-digest>
WORKDIR /app
ENV NODE_ENV=production
COPY --from=builder --chown=node:node /app/package.json ./
COPY --from=builder --chown=node:node /app/node_modules ./node_modules
COPY --from=builder --chown=node:node /app/dist ./dist
USER node
EXPOSE 3000
CMD ["node", "dist/index.js"]
```

Breaks the standard:

```dockerfile
FROM node:latest
COPY . .
RUN npm install
ENV API_KEY=abc123
CMD node dist/index.js
```

It uses `latest` (CT-2), copies everything before installing (CT-3, CT-5),
installs without the lock file (CT-4), runs as root (CT-6), holds a secret
(CT-7), and uses the shell form (CT-8).

## Exceptions

A development image that is never pushed to a registry may skip CT-1.

## Related

- [Secrets](./secrets.md): where the secrets come from instead.
- [Runtime configuration](./runtime-configuration.md): settings as
  environment variables.
- [Dependencies](./dependencies.md): the frozen install, and Renovate.

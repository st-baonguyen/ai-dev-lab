# Dev container image. Same Node base image as ../Dockerfile: keep NODE_VERSION in step with it.
ARG NODE_VERSION=26-alpine
FROM node:${NODE_VERSION}

# libc6-compat: as in ../Dockerfile.
# git, bash, openssh-client: VS Code and git inside the container.
# jq, bash: the Claude Code guard hooks in .claude/hooks/. gitleaks: the Lefthook pre-commit job.
# ripgrep, libgcc, libstdc++: Claude Code on musl (Alpine). postgresql17-client: psql for the local db.
RUN apk add --no-cache \
      libc6-compat git bash openssh-client jq gitleaks ripgrep libgcc libstdc++ postgresql17-client

# Node 25+ no longer ships corepack, so install it as ../Dockerfile does. pnpm itself is fetched on
# first use, at the version pinned in package.json "packageManager".
ENV COREPACK_ENABLE_DOWNLOAD_PROMPT=0
RUN npm install -g corepack@latest && corepack enable

# Claude Code, the approved agent (CLAUDE.md). Pinned to a release older than 7 days, the same rule as
# minimumReleaseAge in pnpm-workspace.yaml. Raise the version on purpose; the auto-updater is off.
ARG CLAUDE_CODE_VERSION=2.1.346
ENV DISABLE_AUTOUPDATER=1 \
    USE_BUILTIN_RIPGREP=0
RUN npm install -g @anthropic-ai/claude-code@${CLAUDE_CODE_VERSION}

# Mount points for the named volumes in docker-compose.yml, owned by the dev user.
RUN mkdir -p /home/node/.claude /home/node/.local/share/pnpm \
 && chown -R node:node /home/node

USER node

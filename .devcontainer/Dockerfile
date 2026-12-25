# Dev container image. Same Node base image as ../Dockerfile: keep NODE_VERSION in step with it.
ARG NODE_VERSION=26-alpine
FROM node:${NODE_VERSION}

# libc6-compat: as in ../Dockerfile.
# git, bash, openssh-client: VS Code and git inside the container.
# jq, bash: the Claude Code guard hooks in .claude/hooks/.
# ripgrep, libgcc, libstdc++: Claude Code on musl (Alpine). postgresql17-client: psql for the local db.
RUN apk add --no-cache \
      libc6-compat git bash openssh-client jq ripgrep libgcc libstdc++ postgresql17-client

# gitleaks: the Lefthook pre-commit job. Alpine has it only in edge/testing, so install the release that
# .github/workflows/ci.yml uses. Keep the version in step with CI and update both checksums with it.
ARG GITLEAKS_VERSION=8.30.1
RUN case "$(apk --print-arch)" in \
      aarch64) arch=arm64; sum=e4a487ee7ccd7d3a7f7ec08657610aa3606637dab924210b3aee62570fb4b080 ;; \
      x86_64) arch=x64; sum=551f6fc83ea457d62a0d98237cbad105af8d557003051f41f3e7ca7b3f2470eb ;; \
      *) echo "gitleaks: unsupported architecture" >&2; exit 1 ;; \
    esac \
 && wget -qO /tmp/gitleaks.tar.gz "https://github.com/gitleaks/gitleaks/releases/download/v${GITLEAKS_VERSION}/gitleaks_${GITLEAKS_VERSION}_linux_${arch}.tar.gz" \
 && echo "${sum}  /tmp/gitleaks.tar.gz" | sha256sum -c - \
 && tar -xzf /tmp/gitleaks.tar.gz -C /usr/local/bin gitleaks \
 && rm /tmp/gitleaks.tar.gz

# Node 25+ no longer ships corepack, so install it as ../Dockerfile does. pnpm itself is fetched on
# first use, at the version pinned in package.json "packageManager".
ENV COREPACK_ENABLE_DOWNLOAD_PROMPT=0
RUN npm install -g corepack@latest && corepack enable

# Claude Code, the approved agent (CLAUDE.md). Pinned to a release older than 7 days, the same rule as
# minimumReleaseAge in pnpm-workspace.yaml. Raise the version on purpose; the auto-updater is off.
# Exception (2026-12-25): 2.1.354, released 2026-12-21, is the first version with Opus 5.6.
ARG CLAUDE_CODE_VERSION=2.1.354
ENV DISABLE_AUTOUPDATER=1 \
    USE_BUILTIN_RIPGREP=0
RUN npm install -g @anthropic-ai/claude-code@${CLAUDE_CODE_VERSION}

# Mount points for the named volumes in docker-compose.yml, owned by the dev user.
RUN mkdir -p /home/node/.claude /home/node/.local/share/pnpm \
 && chown -R node:node /home/node

USER node

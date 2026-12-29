# Trotline demo image. See demo/README.md.
#
#   demo   tour and tool server only (small, no AI)
#   agent  the same, plus Claude Code for the AI investigation

FROM node:24-bookworm-slim AS build
WORKDIR /src
COPY package.json package-lock.json tsconfig.json ./
RUN npm ci --no-audit --no-fund
COPY tools ./tools
COPY catalog ./catalog
COPY evaluation ./evaluation
RUN npm run build && npm prune --omit=dev --no-audit --no-fund

FROM node:24-bookworm-slim AS demo
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build /src/package.json ./
COPY --from=build /src/node_modules ./node_modules
COPY --from=build /src/dist ./dist
COPY LICENSE NOTICE ./
COPY third_party/ocsf/LICENSE ./third_party/ocsf/LICENSE
COPY catalog ./catalog
COPY workflow ./workflow
COPY adapters/claude-code ./adapters/claude-code
COPY bin ./bin
COPY demo ./demo
COPY evidence ./evidence
USER node
ENTRYPOINT ["/app/demo/entrypoint.sh"]
CMD ["tour"]

FROM demo AS agent
# When you change this version, check that Claude Code still refuses a tool that is not on our list:
# adapters/claude-code/README.md, "For maintainers: checking what Claude Code approves".
ARG CLAUDE_CODE_VERSION=2.1.358
USER root
RUN npm install -g --no-audit --no-fund @anthropic-ai/claude-code@${CLAUDE_CODE_VERSION} \
  && npm cache clean --force \
  && mkdir -p /home/node/.claude && chown node:node /home/node/.claude
# Keeps sign-in and transcripts in one folder, so a volume can hold them.
ENV CLAUDE_CONFIG_DIR=/home/node/.claude DISABLE_AUTOUPDATER=1
USER node
CMD ["investigate"]

FROM node:22-bookworm-slim
WORKDIR /app
ARG RENDER_POSTGRES=0
ENV NEXUS_POSTGRES_BUILD=${RENDER_POSTGRES}
COPY --chown=node:node . .
RUN --mount=type=secret,id=proxy_ca set -eu; \
    if [ -f /run/secrets/proxy_ca ]; then export NODE_EXTRA_CA_CERTS=/run/secrets/proxy_ca; fi; \
    apt-get update; \
    apt-get install -y --no-install-recommends ffmpeg ca-certificates openssl fonts-dejavu-core fonts-noto-color-emoji; \
    rm -rf /var/lib/apt/lists/*; \
    npm ci --fetch-retries=2 --no-audit --no-fund; \
    if [ "${RENDER_POSTGRES:-0}" = 1 ]; then \
      DATABASE_URL=postgresql://build:build@localhost/build npm run build; \
    else npm run build; fi; \
    npm prune --omit=dev --no-audit --no-fund; \
    npm cache clean --force; \
    chown -R node:node /app
USER node
ENV NODE_ENV=production PORT=3000
EXPOSE 3000
HEALTHCHECK --interval=30s CMD node -e "fetch('http://127.0.0.1:'+process.env.PORT+'/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["sh","-c","node scripts/database.mjs --apply && exec ./node_modules/.bin/tsx apps/api/server.ts"]

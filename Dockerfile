FROM node:22-alpine AS builder

WORKDIR /app

# Install dependencies first for better layer caching
COPY web/package.json web/package-lock.json web/.npmrc ./web/
RUN npm --prefix web ci

# Copy shared code and web app source
COPY common ./common
COPY web ./web

# Build-time environment variables required by $env/static/private
ARG SERVER_TOKEN
ARG HACKCLUB_AUTH_CLIENT_ID
ARG HACKCLUB_AUTH_CLIENT_SECRET
ARG SLACK_BOT_TOKEN
ARG SLACK_CHANNEL_ID
ARG SLACK_BULLETIN_CHANNEL_ID
ARG SLACK_SIGNING_SECRET

RUN npm --prefix web run build && npm --prefix web prune --omit=dev

FROM node:22-alpine AS runner

WORKDIR /app

ENV NODE_ENV=production
ENV HOST=0.0.0.0
ENV PORT=3000
ENV PROTOCOL_HEADER=x-forwarded-proto
ENV HOST_HEADER=x-forwarded-host

COPY --from=builder /app/web/build ./build
COPY --from=builder /app/web/drizzle ./drizzle
COPY --from=builder /app/web/node_modules ./node_modules
COPY --from=builder /app/web/package.json ./package.json

EXPOSE 3000

CMD ["node", "build"]

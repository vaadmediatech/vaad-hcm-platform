
# Stage 1: Build application
FROM node:24-bookworm-slim AS builder

WORKDIR /app

RUN apt-get update \
    && apt-get install -y --no-install-recommends \
       openssl python3 make g++ \
    && rm -rf /var/lib/apt/lists/*

# Install pnpm
RUN npm install -g pnpm@11.24.0

# Copy dependency configuration
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./

# Copy Prisma schema and migrations
COPY prisma ./prisma/

# Install all dependencies
RUN pnpm install --frozen-lockfile

# Copy application source code
COPY . .

# Generate Prisma Client
RUN pnpm exec prisma generate

# Compile application
RUN pnpm run build


# Stage 2: Database migrations
FROM builder AS migration

# Retain Prisma CLI and development dependencies
CMD ["pnpm", "exec", "prisma", "migrate", "deploy"]


# Stage 3: Production dependencies
FROM builder AS production-deps

# Remove development dependencies
RUN pnpm prune --prod

# Verify Prisma Client and bcrypt
RUN node -e "const {PrismaClient}=require('@prisma/client'); new PrismaClient(); require('bcrypt'); console.log('Dependencies OK')"


# Stage 4: Production runtime
FROM node:24-bookworm-slim AS production

WORKDIR /app

ENV NODE_ENV=production

# Install required runtime system dependencies
RUN apt-get update \
    && apt-get install -y --no-install-recommends \
       openssl ca-certificates \
    && rm -rf /var/lib/apt/lists/*

# Copy production dependencies and compiled application
COPY --from=production-deps --chown=node:node /app/package.json ./
COPY --from=production-deps --chown=node:node /app/node_modules ./node_modules
COPY --from=production-deps --chown=node:node /app/dist ./dist
COPY --from=production-deps --chown=node:node /app/prisma ./prisma

# Run as a non-root user
USER node

EXPOSE 3000

# Start application
CMD ["node", "dist/server.js"]

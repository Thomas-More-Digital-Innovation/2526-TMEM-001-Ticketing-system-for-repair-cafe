# Base stage with dependencies
FROM node:24-alpine AS base
WORKDIR /app

# Install build dependencies for native modules
RUN apk add --no-cache g++ make openssl python3

# Install locked dependencies without lifecycle scripts
COPY package*.json ./
RUN npm ci --ignore-scripts

# Builder stage
FROM base AS builder
WORKDIR /app

# Copy source code
COPY . .

# Generate the Prisma client and build the application
RUN npm run build

# Production stage
FROM node:24-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV APP_ENV=prod

# Install openssl for Prisma
RUN apk add --no-cache openssl

# Create non-root user
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

# Copy necessary files from builder
COPY --from=builder --chown=nextjs:nodejs /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=builder --chown=nextjs:nodejs /app/prisma ./prisma
COPY --from=builder --chown=nextjs:nodejs /app/node_modules ./node_modules

USER nextjs

EXPOSE 3000

ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

# Apply pending migrations before starting the app
CMD ["/bin/sh", "-c", "./node_modules/.bin/prisma migrate deploy && exec node server.js"]

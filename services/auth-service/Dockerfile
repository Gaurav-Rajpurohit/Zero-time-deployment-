# ── Stage 1: Base ──────────────────────────────────────────
# We use node:20-alpine not node:20
# alpine = minimal Linux (5MB vs 900MB)
# Production images should be as small as possible
FROM node:20-alpine

# Set working directory inside container
WORKDIR /app

# ── Copy package files FIRST ───────────────────────────────
# Why copy package.json before source code?
# Docker builds in layers. If source code changes but
# package.json doesn't, Docker uses CACHED npm install.
# This makes rebuilds 10x faster.
COPY package*.json ./

# Install only production dependencies
# --omit=dev skips nodemon and other dev tools
RUN npm install --omit=dev

# ── Copy source code ──────────────────────────────────────
COPY src/ ./src/

# Copy environment example (actual .env comes from Docker Compose)
COPY .env.example .env.example

# Expose the port this service runs on
EXPOSE 5001

# Health check — Docker will use this to monitor container
HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
  CMD wget --quiet --tries=1 --spider \
  http://localhost:5001/api/auth/health || exit 1

# Start the service
CMD ["node", "src/index.js"]

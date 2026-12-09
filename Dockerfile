# Production Dockerfile for Ajora Collection (Full-Stack Express + Web Frontend)
FROM node:20-alpine AS runner

# Create app directory
WORKDIR /app

# Install lightweight healthcheck utility
RUN apk add --no-cache wget

# Copy locked package descriptors for reproducible builds
COPY package.json package-lock.json ./

# Install exact locked production dependencies only
RUN npm ci --omit=dev --no-audit --no-fund && npm cache clean --force

# Copy backend source code & frontend static files owned by non-root node user
COPY --chown=node:node backend/ ./backend/
COPY --chown=node:node frontend/ ./frontend/

# Default environment configuration
ENV NODE_ENV=production
ENV PORT=5000

# Run container as unprivileged non-root user
USER node

# Expose server port
EXPOSE 5000

# Container healthcheck
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:5000/api/health || exit 1

# Start the full-stack server
CMD ["node", "backend/server.js"]

# Production Dockerfile for Ajora Collection (Full-Stack Express + Web Frontend)
FROM node:20-alpine AS runner

# Create app directory
WORKDIR /app

# Install lightweight dependencies
RUN apk add --no-cache wget

# Copy package descriptors
COPY package*.json ./

# Install production dependencies only
RUN npm install --omit=dev --no-audit --no-fund

# Copy backend source code & frontend static files
COPY backend/ ./backend/
COPY css/ ./css/
COPY js/ ./js/
COPY images/ ./images/
COPY index.html ./

# Default environment configuration
ENV NODE_ENV=production
ENV PORT=5000

# Expose server port
EXPOSE 5000

# Container healthcheck
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:5000/api/health || exit 1

# Start the full-stack server
CMD ["node", "backend/server.js"]

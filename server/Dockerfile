# ================================
# CodeBattle — Backend Dockerfile
# ================================

# Stage 1: Production image
FROM node:20-alpine

# Set working directory
WORKDIR /app

# Install dumb-init for proper signal handling
RUN apk add --no-cache dumb-init

# Create non-root user for security
RUN addgroup -S codebattle && adduser -S codebattle -G codebattle

# Copy package files first (for better Docker layer caching)
COPY package*.json ./

# Install production dependencies only
RUN npm ci --only=production && npm cache clean --force

# Copy source code
COPY . .

# Own files by non-root user
RUN chown -R codebattle:codebattle /app

# Switch to non-root user
USER codebattle

# Expose port
EXPOSE 5000

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=10s --retries=3 \
  CMD node -e "const http = require('http'); http.get('http://localhost:5000/api/health', (r) => { process.exit(r.statusCode === 200 ? 0 : 1); }).on('error', () => process.exit(1));"

# Start with dumb-init for proper PID 1 handling
CMD ["dumb-init", "node", "server.js"]
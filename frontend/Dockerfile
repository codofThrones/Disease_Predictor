# ═══════════════════════════════════════════════════
#  Stage 1: Build the React app
# ═══════════════════════════════════════════════════
FROM node:20-alpine AS builder

WORKDIR /app

# Copy package files first for better layer caching
COPY package.json package-lock.json ./

# Install dependencies
RUN npm ci

# Copy source code
COPY . .

# Build argument for API URL (injected at build time)
ARG VITE_API_URL=http://localhost:8000/api
ENV VITE_API_URL=$VITE_API_URL

# Build the production bundle
RUN npm run build

# ═══════════════════════════════════════════════════
#  Stage 2: Serve with Nginx
# ═══════════════════════════════════════════════════
FROM nginx:alpine AS production

# Copy custom Nginx config for SPA routing
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Copy built assets from builder stage
COPY --from=builder /app/dist /usr/share/nginx/html

# Expose port 80
EXPOSE 80

# Nginx runs as daemon by default
CMD ["nginx", "-g", "daemon off;"]

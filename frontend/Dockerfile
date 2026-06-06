FROM node:20-alpine AS builder

WORKDIR /workspace

# Install dependencies first for caching
COPY package.json package-lock.json* ./
RUN npm ci

# Copy code and compile Next.js production build
COPY . .
RUN npm run build

FROM node:20-alpine AS runner

WORKDIR /workspace

ENV NODE_ENV=production

# Copy built files
COPY --from=builder /workspace/package.json ./
COPY --from=builder /workspace/node_modules ./node_modules
COPY --from=builder /workspace/.next ./.next
COPY --from=builder /workspace/public ./public
COPY --from=builder /workspace/src ./src

# Expose port
EXPOSE 3000

ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

# Start Next.js server
CMD ["npm", "run", "start"]

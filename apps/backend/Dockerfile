# Build from the repository root: docker build -f apps/backend/Dockerfile .
FROM node:22-slim
RUN apt-get update && apt-get install -y --no-install-recommends openssl && rm -rf /var/lib/apt/lists/*
WORKDIR /app

COPY package.json package-lock.json .npmrc ./
COPY apps/backend/package.json apps/backend/
RUN npm ci --workspace=apps/backend

COPY apps/backend apps/backend
RUN npm run build --workspace=apps/backend

WORKDIR /app/apps/backend
ENV NODE_ENV=production
USER node
EXPOSE 4000
CMD ["sh", "-c", "npx prisma migrate deploy && exec node dist/index.js"]

# Build from the repository root: docker build -f apps/frontend/Dockerfile .
FROM node:22-slim AS build
WORKDIR /app
COPY package.json package-lock.json .npmrc ./
COPY apps/frontend/package.json apps/frontend/
RUN npm ci --workspace=apps/frontend

COPY apps/frontend apps/frontend
# Next.js writes these addresses into the pages, so they are set when the image is built
ARG NEXT_PUBLIC_API_URL=http://localhost:4000
ARG NEXT_PUBLIC_STORE_URL=http://localhost:3000
ARG NEXT_PUBLIC_RAZORPAY_KEY_ID=
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL NEXT_PUBLIC_STORE_URL=$NEXT_PUBLIC_STORE_URL \
    NEXT_PUBLIC_RAZORPAY_KEY_ID=$NEXT_PUBLIC_RAZORPAY_KEY_ID STANDALONE=1 NEXT_TELEMETRY_DISABLED=1
RUN npm run build --workspace=apps/frontend

FROM node:22-slim
WORKDIR /app
ENV NODE_ENV=production HOSTNAME=0.0.0.0 PORT=3000
COPY --from=build /app/apps/frontend/.next/standalone ./
COPY --from=build /app/apps/frontend/.next/static apps/frontend/.next/static
COPY --from=build /app/apps/frontend/public apps/frontend/public
USER node
EXPOSE 3000
CMD ["node", "apps/frontend/server.js"]

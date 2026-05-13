FROM node:24-slim AS build

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build

FROM node:24-slim AS runtime

WORKDIR /app
ENV NODE_ENV=production
ENV ENABLE_SEED=false
ENV DATABASE_PATH=/tmp/polywine.sqlite
ENV MAX_BODY_BYTES=10485760
ENV CORS_ORIGIN=https://polywine.vercel.app,capacitor://localhost,ionic://localhost

COPY package*.json ./
RUN npm ci --omit=dev --ignore-scripts

COPY --from=build /app/dist ./dist
COPY server ./server

EXPOSE 8080

CMD ["npm", "start"]

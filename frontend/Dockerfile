# syntax=docker/dockerfile:1

# ---- stage 1: build the React app with Vite ----
FROM node:26-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
# the app talks to the relative path /api, nginx forwards it to the API container, so no API address is baked into the bundle
RUN npm run build

# ---- stage 2: nginx serves the built files over HTTPS ----
FROM nginx:stable-alpine
RUN apk add --no-cache openssl

# nginx's own entrypoint turns every file in /etc/nginx/templates into a config, filling in ${VARIABLES} from the environment
COPY docker/nginx.conf.template /etc/nginx/templates/default.conf.template
COPY docker/security-headers.conf /etc/nginx/snippets/security-headers.conf
# scripts in /docker-entrypoint.d run before nginx starts: this one creates a self-signed certificate when none is mounted
COPY docker/40-self-signed-cert.sh /docker-entrypoint.d/40-self-signed-cert.sh
RUN chmod +x /docker-entrypoint.d/40-self-signed-cert.sh

COPY --from=build /app/dist /usr/share/nginx/html

ENV PUBLIC_HOST=localhost \
    PUBLIC_HTTPS_PORT=443
EXPOSE 80 443

HEALTHCHECK --interval=15s --timeout=5s --start-period=15s --retries=5 \
  CMD wget -q --no-check-certificate -O /dev/null https://127.0.0.1/ || exit 1

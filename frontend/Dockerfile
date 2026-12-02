# syntax=docker/dockerfile:1

# ---- build ----
FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
# Backend URL baked into the bundle at build time.
ARG VITE_BACKEND=http://localhost:3000
ENV VITE_BACKEND=$VITE_BACKEND
RUN npm run build

# ---- serve ----
FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
# The app is built with base "/mesh-talk/" (see vite.config.js), so serve it there.
COPY --from=build /app/dist /usr/share/nginx/html/mesh-talk
EXPOSE 80

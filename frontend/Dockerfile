FROM node:18-bullseye-slim as build

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm install --production --include=dev --legacy-peer-deps

COPY frontend/package.json frontend/package-lock.json ./frontend/
RUN cd frontend && npm install --production --include=dev --legacy-peer-deps

COPY frontend ./frontend

WORKDIR /app/frontend
RUN npm run build

FROM nginx:alpine
COPY --from=build /app/frontend/build /usr/share/nginx/html
COPY frontend/nginx.conf /etc/nginx/nginx.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
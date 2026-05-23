FROM node:18-bullseye-slim

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm install --production --include=dev --legacy-peer-deps

COPY backend/package.json backend/package-lock.json ./backend/
RUN cd backend && npm install --production --include=dev --legacy-peer-deps

COPY backend ./backend

WORKDIR /app/backend
RUN npx prisma generate

EXPOSE 5000

COPY backend/docker-entrypoint.sh /usr/local/bin/
RUN chmod +x /usr/local/bin/docker-entrypoint.sh

ENTRYPOINT ["docker-entrypoint.sh"]
CMD ["npm", "run", "dev"]
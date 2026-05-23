#!/bin/sh
set -e

until npx prisma db pull 2>/dev/null || npx prisma migrate deploy 2>/dev/null; do
  sleep 2
done

npx prisma migrate deploy

npx prisma migrate reset --force --skip-seed

npm run db:seed

exec "$@"
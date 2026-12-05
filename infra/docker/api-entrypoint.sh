#!/bin/sh
set -e
npx prisma db push --schema=/app/packages/database/prisma/schema.prisma --skip-generate
node /app/packages/database/dist/seed.js
node /app/apps/api/dist/server.js

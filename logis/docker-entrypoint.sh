#!/bin/sh
set -e
echo "Waiting for Postgres..."
until node --input-type=module -e "import pg from 'pg'; const c = new pg.Client({ host: process.env.SQL_HOST, port: Number(process.env.SQL_PORT || 5432), user: process.env.SQL_USER, password: process.env.SQL_PASSWORD, database: process.env.SQL_DB_NAME }); await c.connect(); await c.end();"; do
  sleep 2
done
echo "Pushing schema..."
npx drizzle-kit push --force --config src/db/drizzle.config.ts
echo "Starting Logis..."
exec npx tsx server.ts

#!/bin/sh
set -eu
node --import tsx scripts/check-runtime.ts
node scripts/database.mjs --apply
exec node --import tsx apps/api/server.ts

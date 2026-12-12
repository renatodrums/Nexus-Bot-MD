#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
npm ci
if [ ! -f .env ]; then npm run setup; fi
npm run init
npm run build

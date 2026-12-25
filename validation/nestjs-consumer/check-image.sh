#!/usr/bin/env bash
# From validation/nestjs-consumer, with generated sources extracted from the track.
set -euo pipefail
if (( $# > 1 )) || [[ $# == 1 && $1 != --scan ]]; then exit 2; fi
revision=$(git rev-parse HEAD)
if [[ -n $(git status --porcelain -- ../..) ]]; then revision+=-dirty; fi
if [[ -n ${GITHUB_SHA:-} && $revision != "$GITHUB_SHA" ]]; then
  echo 'Expected a clean checkout of the workflow revision' >&2
  exit 1
fi
key="nest-check-$(node -p "require('node:crypto').randomUUID()")"
pg='postgres:18.4-alpine@sha256:9a8afca54e7861fd90fab5fdf4c42477a6b1cb7d293595148e674e0a3181de15'
cleanup() {
  docker rm -fv "$key-api" "$key-db" >/dev/null 2>&1 || true
  docker network rm "$key" >/dev/null 2>&1 || true
  docker image rm "$key" >/dev/null 2>&1 || true
}
trap cleanup EXIT
# Only these five inputs enter the build context. Exclude all local configuration.
tar -cf - generated/Dockerfile generated/src tsconfig.json package.json package-lock.json |
  docker build --label "org.opencontainers.image.revision=$revision" -f generated/Dockerfile -t "$key" -
id=$(docker image inspect "$key" --format '{{.Id}}')
[[ $id =~ ^sha256:[a-f0-9]{64}$ ]]
runtime=(--read-only --tmpfs /tmp:rw,noexec,nosuid,size=32m --cap-drop ALL --security-opt no-new-privileges)
docker run --rm --network none "${runtime[@]}" "$id" node -e "
  const fs = require('node:fs');
  const check = require('node:assert/strict');
  check.equal(process.version, 'v24.24.0');
  check.equal(process.getuid(), 65532);
  for (const path of ['/bin/sh', '/usr/bin/apt', '/usr/local/bin/npm', 'node_modules/typescript', 'generated', 'test']) {
    check(!fs.existsSync(path), path);
  }
  require('./dist/main.js');
"
if [[ ${1:-} == --scan ]]; then bash scan-image.sh "$id" "$revision"; fi
# No host ports, shared volumes, external database or notification traffic.
docker network create --internal "$key" >/dev/null
export POSTGRES_PASSWORD
POSTGRES_PASSWORD=$(node -p "require('node:crypto').randomBytes(24).toString('hex')")
docker run -d --name "$key-db" --network "$key" --network-alias db \
  -e POSTGRES_PASSWORD --tmpfs /var/lib/postgresql "$pg" >/dev/null
for _ in {1..60}; do
  if docker exec "$key-db" pg_isready -q -h 127.0.0.1 -U postgres; then break; fi
  sleep 1
done
docker exec "$key-db" pg_isready -h 127.0.0.1 -U postgres
export DATABASE_URL="postgresql://postgres:$POSTGRES_PASSWORD@db:5432/postgres"
runtime+=(--network "$key" -e DATABASE_URL)
docker run --rm "${runtime[@]}" "$id" node dist/main.js migrate
docker run --rm "${runtime[@]}" -e NOTIFICATION_URL=http://127.0.0.1:9000 -e NOTIFICATION_TOKEN=fixture \
  "$id" node dist/main.js notify
docker run --rm "${runtime[@]}" "$id" node dist/main.js prune
docker run -d --name "$key-api" --network-alias api -e HOST=0.0.0.0 "${runtime[@]}" "$id" >/dev/null
docker run --rm --network "$key" --read-only --cap-drop ALL --security-opt no-new-privileges "$id" node -e "
  const { setTimeout: wait } = require('node:timers/promises');
  (async () => {
    for (let n = 0; n < 60; n++) {
      const get = path => fetch('http://api:3000' + path, {signal: AbortSignal.timeout(5000)});
      const ready = await get('/health/ready').catch(() => null);
      if (ready) {
        const check = require('node:assert/strict');
        check.equal(ready.status, 200);
        check.equal((await get('/session')).status, 401);
        return;
      }
      await wait(500);
    }
    throw new Error('API did not start');
  })().catch(error => { console.error(error); process.exitCode = 1; });
"

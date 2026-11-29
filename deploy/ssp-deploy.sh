#!/bin/bash
set -euo pipefail
umask 027

[[ $# == 1 && $1 =~ ^[0-9a-f]{40}$ ]] || exit 64
revision=$1
root=/srv/ssp-soft
upstream=https://github.com/Megapolis-Media/2026-11-27-SSP-SITE.git
exec 9>"$root/.deploy.lock"
flock -w 30 9

if [[ ! -d "$root/source.git" ]]; then
  git init --bare "$root/source.git"
fi
git -C "$root/source.git" fetch --no-tags "$upstream" refs/heads/master
actual=$(git -C "$root/source.git" rev-parse FETCH_HEAD)
[[ $actual == "$revision" ]] || { echo "Revision is no longer the head of master" >&2; exit 1; }

context=$(mktemp -d "$root/build.XXXXXXXX")
trap 'rm -rf -- "$context"' EXIT
git -C "$root/source.git" archive "$revision" | tar -xf - -C "$context"
docker build --build-arg "BUILD_REVISION=$revision" \
  --label "org.opencontainers.image.revision=$revision" --tag "ssp-soft:$revision" "$context"

compose() {
  local rev=$1
  shift
  SSP_IMAGE="ssp-soft:$rev" docker compose --project-directory "$root" -p ssp-soft \
    -f "$root/compose.yaml" "$@"
}

previous=
if [[ -f "$root/.release" ]]; then
  read -r previous < "$root/.release"
  [[ $previous =~ ^[0-9a-f]{40}$ ]]
fi
rollback() {
  echo 'SSP deployment failed' >&2
  compose "$revision" logs --tail 25 web >&2 || true
  if [[ -n $previous ]]; then
    compose "$previous" up -d --wait --wait-timeout 90 || true
  else
    compose "$revision" stop web || true
  fi
}
if [[ -n $previous ]]; then
  compose "$previous" stop web
  if ! tar -C "$root" -czf "$root/backups/$(date -u +%Y%m%dT%H%M%S)-$previous.tar.gz" data; then
    rollback
    exit 1
  fi
fi
if ! compose "$revision" up -d --wait --wait-timeout 120 ||
   ! curl -fsS --max-time 8 http://127.0.0.1:18180/api/health | grep -Fq "\"revision\":\"$revision\""; then
  rollback
  exit 1
fi
printf '%s\n' "$revision" > "$root/.release.next"
mv -f "$root/.release.next" "$root/.release"
printf 'SSP live on loopback at revision %s\n' "$revision"

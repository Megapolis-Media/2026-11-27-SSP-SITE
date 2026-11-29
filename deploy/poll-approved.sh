#!/bin/bash
set -euo pipefail

root=/srv/ssp-soft
upstream=https://github.com/Megapolis-Media/2026-11-27-SSP-SITE.git
api=https://api.github.com/repos/Megapolis-Media/2026-11-27-SSP-SITE
revision=$(timeout 20 git ls-remote --refs "$upstream" refs/heads/master | cut -f1)
[[ $revision =~ ^[0-9a-f]{40}$ ]]
if [[ -f "$root/.release" ]] && read -r deployed < "$root/.release" && [[ $deployed == "$revision" ]]; then
  exit 0
fi

runs=$(curl -fsS --max-time 15 -G "$api/actions/workflows/deploy-production.yml/runs" \
  --data-urlencode branch=master --data-urlencode event=push \
  --data-urlencode status=success --data-urlencode "head_sha=$revision" --data-urlencode per_page=5)
if ! printf '%s' "$runs" | python3 -c '
import json, sys
expected = sys.argv[1]
runs = json.load(sys.stdin)["workflow_runs"]
ok = any(
    run.get("head_sha") == expected
    and run.get("head_branch") == "master"
    and run.get("event") == "push"
    and run.get("conclusion") == "success"
    and (run.get("head_repository") or {}).get("full_name") == "Megapolis-Media/2026-11-27-SSP-SITE"
    for run in runs
)
raise SystemExit(0 if ok else 1)
' "$revision"; then
  exit 0
fi
exec /usr/local/sbin/ssp-deploy "$revision"

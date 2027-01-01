#!/usr/bin/env bash
# The production Deployment has no imagePullSecrets. Use a clean runner and
# exercise exactly the public image Argo CD would pull, without rebuilding it.
set -euo pipefail
image=$(python - <<'PY'
import re
import yaml
from pathlib import Path
docs = yaml.safe_load_all(Path("k8s/base/api.yaml").read_text())
deployment, = [doc for doc in docs if doc["kind"] == "Deployment"]
api, = [c for c in deployment["spec"]["template"]["spec"]["containers"] if c["name"] == "api"]
if not re.fullmatch(r"ghcr\.io/rock824/whut-the-chess-api@sha256:[a-f0-9]{64}", api["image"]):
    raise SystemExit("The API requires a registry digest")
print(api["image"])
PY
)
rollback=ghcr.io/rock824/whut-the-chess-api@sha256:662a5ef1a0cfe3c60fd6052f86030c83e4641efd106d8b394b4d9c06f83f8079
docker pull "$rollback"
docker pull "$image"
work=$(mktemp -d)
id=$(docker create "$image")
trap 'docker rm "$id" >/dev/null' EXIT
docker cp "$id:/app/app" "$work/app"
docker cp "$id:/app/requirements.txt" "$work/requirements.txt"
diff -qr -x __pycache__ backend/app "$work/app"
cmp backend/requirements.txt "$work/requirements.txt"
docker tag "$image" chess-api:rehearsal
echo "Pinned image matches API source and requirements. Both registry pulls succeeded."

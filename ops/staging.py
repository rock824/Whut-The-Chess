"""Render an isolated, private rehearsal. Never apply resources or read cluster credentials."""
import argparse
import json
from pathlib import Path
import re
import secrets

import yaml


ROOT = Path(__file__).resolve().parents[1]
NS = "whit-chess-staging"
ORIGIN = "https://127.0.0.1:18443"
API = "ghcr.io/rock824/whut-the-chess-api"


def pinned(image, digest):
    if not re.fullmatch(r"sha256:[0-9a-f]{64}", digest):
        raise ValueError("Supply a registry SHA-256 manifest digest")
    return image + "@" + digest


def load(path):
    return list(yaml.safe_load_all((ROOT / "k8s" / path).read_text(encoding="utf8")))


def generate_secret():
    password = secrets.token_hex(32)
    return {"apiVersion": "v1", "kind": "Secret",
            "metadata": {"namespace": NS, "name": "whit-chess-secrets"},
            "stringData": {"postgres-password": password,
                           "database-url": f"postgresql://whit_chess:{password}@postgres.{NS}.svc:5432/whit_chess",
                           "session-secret": secrets.token_hex(48),
                           "registration-code": secrets.token_hex(12)}}


def render(api_digest, pg_digest):
    db = pinned("postgres:17-alpine", pg_digest)
    api = pinned(API, api_digest)
    resources = load("base/network-policy.yaml") + load("base/postgres.yaml")
    resources += [r for r in load("base/api.yaml") if r["kind"] in ("Deployment", "Service")]
    resources += [r for r in load("optional/postgres-backup-nfs.yaml.example")
                  if r["kind"] in ("CronJob", "NetworkPolicy", "PersistentVolumeClaim")]
    for obj in resources:
        kind, spec = obj["kind"], obj["spec"]
        obj["metadata"]["namespace"] = NS
        if kind == "PersistentVolumeClaim":
            spec.update(storageClassName="longhorn", accessModes=["ReadWriteOnce"])
            spec["resources"]["requests"]["storage"] = "1Gi"
        elif kind == "NetworkPolicy" and obj["metadata"]["name"] == "api-access":
            # Only local pods and database/DNS. No external SMTP or shared ingress.
            spec["ingress"][0]["from"] = [{"podSelector": {}}]
            spec["egress"] = [rule for rule in spec["egress"]
                              if all(p["port"] in (53, 5432) for p in rule["ports"])]
        elif kind == "CronJob":
            spec["suspend"] = True
            spec["successfulJobsHistoryLimit"] = 1
            spec["jobTemplate"]["spec"]["template"]["spec"]["containers"][0]["image"] = db
        elif kind in ("Deployment", "StatefulSet"):
            spec["replicas"] = 1
            pod = spec["template"]["spec"]
            pod["automountServiceAccountToken"] = False
            container = pod["containers"][0]
            container["image"] = db if kind == "StatefulSet" else api
            if kind == "Deployment":
                container["env"] = [v for v in container["env"]
                                    if v["name"] in ("SESSION_SECRET", "DATABASE_URL", "REGISTRATION_CODE")]
                container["env"].extend({"name": key, "value": ORIGIN}
                                        for key in ("APP_BASE_URL", "ALLOWED_ORIGINS"))
    return resources


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("command", choices=["secret", "render", "pin"])
    parser.add_argument("--api")
    parser.add_argument("--postgres")
    args = parser.parse_args()
    if args.command == "secret":
        import sys
        if sys.stdout.isatty():
            parser.error("Pipe directly to kubectl create -f - in the staging namespace")
        print(json.dumps(generate_secret()))
    elif args.command == "pin" and args.api:
        # Print the reviewed production file for diffing. Never mutate the tracked base here.
        source = (ROOT / "k8s/base/api.yaml").read_text(encoding="utf8")
        replacement = pinned(API, args.api)
        changed, count = re.subn(r"(?m)^(\s*image: )" + re.escape(API) +
                                 r"(?::latest|@sha256:[a-f0-9]{64})$",
                                 lambda m: m[1] + replacement, source)
        if count != 1:
            parser.error("Expected exactly one supported API image")
        print(changed, end="")
    elif args.command == "render" and args.api and args.postgres:
        print(yaml.safe_dump_all(render(args.api, args.postgres), sort_keys=False))
    else:
        parser.error("Both image digests are required")

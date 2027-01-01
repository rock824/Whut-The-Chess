# Private rehearsal and promotion

Production remains on hold. These tools prepare an isolated rehearsal. Nothing in this directory creates an Argo CD Application, changes DNS or routes public traffic. Run from the repository root at the reviewed revision with Python 3.11+, PyYAML and Node 22+. Use a fresh browser profile with synthetic data.

## Validate before connecting

Run `python tests/staging.py` and `node tests/preview.mjs` with Chrome, Playwright and OpenSSL installed. The preview test uses a disposable certificate, a simulated API and local ports 18443 and 18880. The separate account CI test runs the real API container and PostgreSQL with a private inbox. Neither test validates the cluster.

Build the reviewed API before promotion using a push to a release-candidate/chess-api-* branch or a manual Build Chess API run on the reviewed revision. Candidate tags use rc-COMMIT. The older workflow on main can publish latest. Capture the registry manifest digest from the job summary and verify it corresponds to the reviewed source. Obtain the approved postgres:17-alpine manifest digest from the registry too. A Docker image ID or ZIP checksum cannot substitute for a registry digest. Merging the pinned revision does not rebuild the tested image.

## Private cluster session

Confirm the Kubernetes context, NetworkPolicy enforcement, Longhorn capacity and registry access first. Use a cluster account scoped to staging after the namespace is provisioned. Stop if the namespace already exists until ownership and contents have been checked. Use a shell with pipeline failure propagation. Do not log or save generated credentials.

```sh
set -euo pipefail
kubectl config current-context
kubectl create namespace whit-chess-staging
python ops/staging.py secret | kubectl -n whit-chess-staging create -f -
mkdir -p dist
python ops/staging.py render --api "$API_DIGEST" --postgres "$PG_DIGEST" > dist/staging.yaml
kubectl -n whit-chess-staging apply --dry-run=server -f dist/staging.yaml
kubectl -n whit-chess-staging apply -f dist/staging.yaml
kubectl -n whit-chess-staging rollout status statefulset/postgres --timeout=5m
kubectl -n whit-chess-staging rollout status deployment/whit-chess-api --timeout=5m
kubectl -n whit-chess-staging port-forward --address 127.0.0.1 service/whit-chess-api 18880:80
```

The renderer uses two new 1 GiB Longhorn claims. It omits the public ingress, email variables and external SMTP policy. The backup job is suspended. Never copy a production Secret, database, backup or SMTP account. Retrieve the staging invite through the operator's private credential workflow. Never regenerate credentials against an existing database.

In another terminal run `node ops/preview.mjs PRIVATE_KEY_FILE CERTIFICATE_FILE` with a locally trusted certificate for 127.0.0.1. Keep both files outside the repository. Open https://127.0.0.1:18443/health and verify the status before opening the root page. Use only the staging port-forward. The preview sends account requests to that port. No other local service should occupy it. Check registration, saves across two sessions, sign-out, offline restart and a clean rollback. Stop the listener and port-forward when done. Restrict access to both persistent claims until reviewed cleanup.

For a manual synthetic backup use `kubectl -n whit-chess-staging create job --from=cronjob/whit-chess-postgres-backup rehearsal-001`. Confirm job success and restore the archive on a separate empty database as described in [production recovery](PRODUCTION.md). The staging claim shares the cluster failure domain. Retain an independent protected recovery copy for production.

## Operations

Run `python ops/backup_status.py` with read-only access to the production CronJob. A missing job, suspended schedule, inaccessible cluster or stale timestamp requires investigation. Check the newest successful Longhorn backup for the actual database claim in Whitplex Backup Operations. Verify the separate dump destination, retention, restore duration and restored row counts before signing off. Do not assume the historical NFS path exists.

For either namespace generate the monitoring files. Import the JSON into Grafana with the correct Prometheus source. Check the selectors against live series and review the rules in the monitoring GitOps project before enabling them. For Prometheus Operator put the generated groups under spec.groups and use the installed rule selector labels. The production dump alert intentionally covers an absent job. Staging omits that alert because its schedule is suspended.

```sh
python ops/monitoring.py dashboard whit-chess > dist/chess-dashboard.json
python ops/monitoring.py rules whit-chess > dist/chess-rules.yml
promtool check rules dist/chess-rules.yml
python ops/staging.py pin --api "$API_DIGEST" > dist/proposed-api.yaml
git diff --no-index k8s/base/api.yaml dist/proposed-api.yaml
```

The diff command returns one when the proposed file differs. Only the API image should change. Retain the old running digest, review the new pin in Git and repeat the release gates on the final tree before promotion. Do not merge a moving tag. Roll back by restoring the prior digest using the same review process. Record alert delivery and measure latency, error rates and capacity separately.

## Arcade cutover

The private homepage serves chess under /chess/ with the worker confined to that path. A public release needs its own reviewed account routing, mail links, approved origins and TLS. Never publish the preview proxy or its test configuration. Keep the original site available until guest saves and account recovery have been tested across origins. Local progress does not automatically move between sites. Add other games only after reviewing their assets, permissions, browser storage keys and worker scopes.

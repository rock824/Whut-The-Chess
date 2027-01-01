# Whit the Chess release and rollback checklist

**Hold production until sign-off.** This checklist covers the existing chess site. Arcade migration is independent. A merge to main can trigger Pages and automated Argo CD reconciliation of k8s/base. The Deployment references an already built image by digest. Do not use a merge to test these integrations.

## Release evidence

Use the [private rehearsal guide](STAGING.md) for the separate namespace, preview, digest selection, backup check and monitoring files.

- Record the approved PR SHA, the actual tested checkout, CI run URLs and artifact checksum. Require both workflows on the final change. Actions may test a temporary merge commit. Rebuild and recheck if the release tree changes.
- Verify the archive checksum, extract into a clean directory and use only the candidate frontend files. Keep DNS and Pages custom-domain settings separate. Never include private artwork, environment files, user data or Kubernetes secrets. The standalone HTML is for offline play.
- Stage the frontend and API together on isolated HTTPS origins. Set config.js, ALLOWED_ORIGINS, APP_BASE_URL and the API cookie domain to staging values before refreshing offline assets. Use a separate PostgreSQL database, invite and signing secrets, and controlled mail recipients. Confirm no production API calls. Never run the test suite against a real database.
- Test registration, two devices editing the same save, both conflict choices, verified email, PIN reset, old-session invalidation and sign-out. Test offline play, reconnect and update from the last release with a saved game. Local CI uses synthetic accounts and does not establish real SMTP delivery or Cloudflare routing.
- Complete the device, learner and accessibility checks in [CANDIDATE.md](CANDIDATE.md). Record the tester, build, device, browser, outcome and unresolved issues without personal data. Confirm privacy, hosting terms and content rights before distribution.

## Operations

- Record current frontend archive, API image digest, manifests, database backup time and rollback owner. Capture the running digest for each replica and update the rollback reference in tests/release-image.sh for each release. CI pulls both images, compares the candidate source with the checkout and exercises the pinned image with test accounts. Check the running platform manifest against the approved image index after rollout.
- The optional backup manifest is outside the Argo CD base. Verify a recent successful job, restricted storage, retention and a separate protected copy. Monitor missed schedules, failed jobs and age over 26 hours. Never put a real backup or configured private NFS manifest in Git or CI artifacts.
- Restore a trusted recent archive into a new isolated database using pg_restore with --exit-on-error --single-transaction --no-owner --no-acl. Verify tables, constraints, row counts, test login and saved progress with a controlled account. Record restore duration and recovery point. Do not overwrite production. The CI drill verifies the script and synthetic records only.
- Before approving traffic, measure expected peak concurrency in staging, confirm resource headroom, test alerts and establish latency and error thresholds. Monitor HTTPS and /health from outside the cluster, replica availability, PostgreSQL storage, response times, 5xx and sync failures. Keep tokens, PINs, invitation codes, emails, request bodies and recovery links out of alerts.

## Promotion and recovery

1. After approval, coordinate the release triggers. Validate API compatibility with the current frontend first. The API must support revision checks before relying on conflict protection. Legacy clients can still overwrite a newer save. Close old tabs and verify the new worker controls reopened sessions.
2. Check Argo CD sync, both replicas and their image digests, database readiness, HTTPS and the public game. Verify an approved test account can save and reload. Watch login errors, unexpected conflict rates, mail failures and static asset failures.
3. Stop promotion on a failed smoke test, data loss or service degradation. Restore the previous frontend through the configured publisher and revert the API digest in Git if required. Confirm reconciliation and recheck the same probes. Do not roll back the database for an application-only regression. Escalate suspected data damage and preserve evidence before recovery.

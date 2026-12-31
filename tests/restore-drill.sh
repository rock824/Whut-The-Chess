#!/usr/bin/env bash
# Only run against the disposable PostgreSQL service of this GitHub Actions job.
set -euo pipefail
[[ "${GITHUB_ACTIONS:-}" == true && "${TEST_SERVICE:-}" =~ ^[0-9a-f]{12,64}$ ]]
db() { docker exec -i "$TEST_SERVICE" "$@"; }
db mkdir /backups
sed -n '/^                  set -eu$/,/^                  find /s/^                  //p' \
  k8s/optional/postgres-backup-nfs.yaml.example | db sh -c 'cat > /tmp/backup.sh'
db grep -q 'pg_restore' /tmp/backup.sh
db psql -U chess -d chess_test -v ON_ERROR_STOP=1 <<'SQL'
INSERT INTO players(id,username,username_key,pin_hash)
VALUES ('00000000-0000-4000-8000-000000000001','RestoreQA','restoreqa','synthetic');
INSERT INTO player_progress(player_id,data)
VALUES ('00000000-0000-4000-8000-000000000001','{"xp":321,"lessons":[1,2]}');
SQL
db sh -eu <<'SH'
export PGUSER=chess PGDATABASE=chess_test
if PGDATABASE=missing_test_database sh /tmp/backup.sh; then
  echo 'Invalid source unexpectedly produced a backup' >&2
  exit 1
fi
test -z "$(ls -A /backups)"
sh /tmp/backup.sh
createdb chess_restore_test
pg_restore --exit-on-error --single-transaction --no-owner --no-acl -d chess_restore_test /backups/*.dump
test "$(psql -XAt -d chess_restore_test -c "SELECT data->>'xp' FROM player_progress JOIN players ON players.id=player_id WHERE username_key='restoreqa'")" = 321
echo "Restore to an empty database verified against synthetic progress."
SH

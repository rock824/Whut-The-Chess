"""Read-only check of the scheduled logical backup job, independent of Longhorn."""
import json
import subprocess
from datetime import datetime, timezone, timedelta


def check(job, now):
    meta = job["metadata"]
    if (job["kind"], meta["namespace"], meta["name"]) != (
            "CronJob", "whit-chess", "whit-chess-postgres-backup"):
        raise ValueError("Unexpected backup job")
    if job["spec"].get("suspend"):
        raise ValueError("Backup schedule suspended")
    last = job.get("status", {}).get("lastSuccessfulTime")
    if not last:
        raise ValueError("No successful logical backup job recorded")
    age = now - datetime.fromisoformat(last.replace("Z", "+00:00"))
    if not timedelta(0) <= age <= timedelta(hours=26):
        raise ValueError("Backup timestamp is stale or in the future")
    return last


if __name__ == "__main__":
    job = json.loads(subprocess.check_output([
        "kubectl", "--request-timeout=15s", "-n", "whit-chess", "get",
        "cronjob", "whit-chess-postgres-backup", "-o", "json"]))
    print("Last successful dump job", check(job, datetime.now(timezone.utc)))
    print("Verify archive access, Longhorn coverage and an isolated restore separately.")

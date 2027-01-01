"""Fail closed if production wiring appears in staging."""
import json
from pathlib import Path
import sys
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from ops import staging, monitoring, backup_status
from datetime import datetime, timezone


class Isolation(unittest.TestCase):
    def test_backup_age(self):
        now = datetime(2026, 12, 30, 12, tzinfo=timezone.utc)
        job = {"kind":"CronJob", "metadata":{"namespace":"whit-chess","name":"whit-chess-postgres-backup"},
               "spec":{}, "status":{}}
        for stamp in [None, "2026-12-29T09:59:59Z", "2026-12-30T12:00:01Z"]:
            job["status"]["lastSuccessfulTime"] = stamp
            with self.assertRaises(ValueError):
                backup_status.check(job, now)
        job["status"]["lastSuccessfulTime"] = "2026-12-29T10:00:00Z"
        self.assertTrue(backup_status.check(job, now))
        job["spec"]["suspend"] = True
        with self.assertRaises(ValueError):
            backup_status.check(job, now)

    def test_staging(self):
        docs = staging.render("sha256:"+"a"*64, "sha256:"+"b"*64)
        self.assertEqual({obj["metadata"].get("namespace") for obj in docs}, {staging.NS})
        self.assertEqual({obj["kind"] for obj in docs}, {
            "Deployment", "StatefulSet", "PersistentVolumeClaim", "NetworkPolicy", "Service", "CronJob"})
        data = json.dumps(docs)
        for forbidden in ["whitplex.com", "github.io", "latest", "SMTP_", "COOKIE_DOMAIN",
                          "whit-chess-email", "nfs", "NodePort", "LoadBalancer", "ipBlock"]:
            self.assertNotIn(forbidden, data)
        self.assertEqual(data.count("@sha256:"), 3)
        self.assertEqual(data.count(staging.ORIGIN), 2)
        self.assertEqual(data.count('"storageClassName": "longhorn"'), 2)
        self.assertTrue(next(o for o in docs if o["kind"] == "CronJob")["spec"]["suspend"])
        policies = {r["metadata"]["name"]: r["spec"] for r in docs if r["kind"] == "NetworkPolicy"}
        self.assertEqual(policies["api-access"]["ingress"][0]["from"], [{"podSelector": {}}])
        self.assertEqual(set(policies["whit-chess-default-deny"]["policyTypes"]), {"Ingress","Egress"})
        self.assertIn("backup-egress", policies)
        self.assertIn("postgres-from-backup", policies)

    def test_credentials(self):
        a, b = staging.generate_secret(), staging.generate_secret()
        self.assertEqual(a["metadata"]["namespace"], staging.NS)
        self.assertTrue(all(v != b["stringData"][k] for k,v in a["stringData"].items()))
        self.assertIn("@postgres.whit-chess-staging.svc:", a["stringData"]["database-url"])

    def test_reject_tags(self):
        for bad in ("latest", "", "sha256:short", "sha256:"+"g"*64):
            with self.assertRaises(ValueError):
                staging.render(bad, "sha256:"+"b"*64)

    def test_metrics(self):
        for ns, count in [(staging.NS, 3), ("whit-chess", 4)]:
            self.assertEqual(len(monitoring.dashboard(ns)["panels"]), 4)
            rules = monitoring.rules(ns)["groups"][0]["rules"]
            self.assertEqual(len(rules), count)
            for rule in rules:
                self.assertIn(f'namespace="{ns}"', rule["expr"])
                self.assertIn("absent(", rule["expr"])


if __name__ == "__main__":
    unittest.main()

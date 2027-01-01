"""Generate an importable Grafana dashboard or standalone Prometheus rules."""
import argparse
import json

import yaml


def metrics(namespace):
    def query(name, selector):
        return f'max({name}{{namespace="{namespace}",{selector}}})'

    return [
        ("Available API replicas", query("kube_deployment_status_replicas_available", 'deployment="whit-chess-api"'), "short"),
        ("Ready database replicas", query("kube_statefulset_status_replicas_ready", 'statefulset="postgres"'), "short"),
        ("Database disk used", "100 * " + query("kubelet_volume_stats_used_bytes", 'persistentvolumeclaim="whit-chess-postgres"') +
         " / " + query("kubelet_volume_stats_capacity_bytes", 'persistentvolumeclaim="whit-chess-postgres"'), "percent"),
        ("Time since successful dump job", "time() - " + query("kube_cronjob_status_last_successful_time",
                                                              'cronjob="whit-chess-postgres-backup"'), "s"),
    ]


def dashboard(namespace):
    panels = []
    for i, (title, expr, unit) in enumerate(metrics(namespace)):
        panels.append({"id": i+1, "type": "timeseries", "title": title,
                       "gridPos": {"h": 8, "w": 12, "x": i % 2 * 12, "y": i // 2 * 8},
                       "fieldConfig": {"defaults": {"unit": unit}, "overrides": []},
                       "datasource": {"type": "prometheus", "uid": "${DS_PROMETHEUS}"},
                       "targets": [{"refId": "A", "expr": expr, "legendFormat": title}]})
    return {"title": "Whit the Chess / " + namespace, "uid": namespace + "-health", "schemaVersion": 39,
            "time": {"from": "now-48h", "to": "now"}, "refresh": "1m", "panels": panels,
            "__inputs": [{"name": "DS_PROMETHEUS", "label": "Prometheus", "type": "datasource",
                          "pluginId": "prometheus", "pluginName": "Prometheus"}]}


def rules(namespace):
    items = []
    tests = [("ApiUnavailable", "< 2" if namespace == "whit-chess" else "< 1"),
             ("DatabaseUnavailable", "< 1"), ("DiskPressure", "> 85"), ("BackupOverdue", "> 93600")]
    for (title, expr, _), (name, threshold) in zip(metrics(namespace), tests):
        if namespace == "whit-chess-staging" and name == "BackupOverdue":
            continue  # Synthetic backups run manually.
        items.append({"alert": "WhitChess" + name,
                      "expr": f"(({expr}) {threshold}) or absent({expr})",
                      "for": "10m", "labels": {"namespace": namespace, "severity": "warning"},
                      "annotations": {"summary": title + " outside target or telemetry missing"}})
    return {"groups": [{"name": namespace, "rules": items}]}


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("kind", choices=["dashboard", "rules"])
    parser.add_argument("namespace", choices=["whit-chess", "whit-chess-staging"])
    opts = parser.parse_args()
    if opts.kind == "rules":
        print(yaml.safe_dump(rules(opts.namespace)))
    else:
        print(json.dumps(dashboard(opts.namespace), indent=2))

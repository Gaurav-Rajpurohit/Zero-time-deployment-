#!/usr/bin/env python3
"""
Post-Deployment Data Integrity & Consistency Auditor
Task Manager Blue-Green Deployment Project
"""

import argparse
import json
import os
import sys
import urllib.request

def fetch_db_tasks(url: str) -> list:
    try:
        req = urllib.request.Request(url, headers={"User-Agent": "ConsistencyAuditor/1.0"})
        with urllib.request.urlopen(req, timeout=10.0) as resp:
            if resp.getcode() == 200:
                data = json.loads(resp.read().decode('utf-8'))
                return data if isinstance(data, list) else data.get("tasks", [])
    except Exception as e:
        print(f"[Auditor Error] Failed to fetch tasks from {url}: {e}")
    return []

def main():
    parser = argparse.ArgumentParser(description="Post-Deployment Consistency Auditor")
    parser.add_argument("--url", type=str, default="http://localhost:5003/api/tasks", help="Tasks GET API endpoint")
    parser.add_argument("--manifest", type=str, default="scripts/write_manifest.json", help="Path to write manifest")
    parser.add_argument("--output-report", type=str, default="scripts/audit_report.json", help="Output report file")

    args = parser.parse_args()
    
    if not os.path.exists(args.manifest):
        print(f"[Auditor Error] Manifest file {args.manifest} not found.")
        sys.exit(1)

    with open(args.manifest, "r") as f:
        manifest = json.load(f)

    successful_manifest = [m for m in manifest if m.get("success")]
    expected_uuids = {m["uuid"] for m in successful_manifest}
    
    print(f"[Auditor] Auditing {len(successful_manifest)} client-acknowledged writes against target DB...")
    db_tasks = fetch_db_tasks(args.url)
    print(f"[Auditor] Fetched {len(db_tasks)} total records from DB.")

    found_uuids = set()
    duplicate_count = 0

    for t in db_tasks:
        desc = t.get("description", "")
        if "UUID:" in desc:
            uid = desc.split("UUID:")[1].strip()
            if uid in found_uuids:
                duplicate_count += 1
            else:
                found_uuids.add(uid)

    missing_writes = expected_uuids - found_uuids
    lost_write_count = len(missing_writes)
    
    integrity_score = 100.0 if len(expected_uuids) == 0 else ((len(expected_uuids) - lost_write_count) / len(expected_uuids)) * 100.0

    report = {
        "client_acknowledged_writes": len(expected_uuids),
        "found_writes_in_db": len(found_uuids),
        "lost_writes": lost_write_count,
        "duplicate_writes": duplicate_count,
        "data_integrity_score_pct": integrity_score,
        "is_consistent": lost_write_count == 0 and duplicate_count == 0
    }

    print("\n" + "="*50)
    print("      DATA CONSISTENCY & INTEGRITY AUDIT REPORT")
    print("="*50)
    print(f" Client-Acknowledged Writes : {report['client_acknowledged_writes']}")
    print(f" Verified DB Records        : {report['found_writes_in_db']}")
    print(f" Lost Writes (Unpersisted)  : {report['lost_writes']}")
    print(f" Duplicate Writes           : {report['duplicate_writes']}")
    print(f" Data Integrity Score       : {report['data_integrity_score_pct']:.2f}%")
    print(f" Strict Consistency Result  : {'PASSED (Zero Lost Writes)' if report['is_consistent'] else 'FAILED (Data Divergence Detected)'}")
    print("="*50 + "\n")

    os.makedirs(os.path.dirname(os.path.abspath(args.output_report)), exist_ok=True)
    with open(args.output_report, "w") as f:
        json.dump(report, f, indent=2)

if __name__ == "__main__":
    main()

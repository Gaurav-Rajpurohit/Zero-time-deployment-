#!/usr/bin/env python3
"""
Continuous Write Workload Generator
Task Manager Blue-Green Deployment Project
"""

import argparse
import json
import os
import sys
import time
import uuid
import urllib.request
import urllib.error
from concurrent.futures import ThreadPoolExecutor

def send_write_task(url: str, seq: int) -> dict:
    task_id = str(uuid.uuid4())
    payload = {
        "title": f"Write Consistency Task #{seq}",
        "description": f"UUID:{task_id}",
        "seq": seq,
        "client_timestamp": time.time()
    }
    data = json.dumps(payload).encode('utf-8')
    
    start_time = time.time()
    status_code = 0
    success = False
    
    try:
        req = urllib.request.Request(
            url,
            data=data,
            headers={"Content-Type": "application/json", "User-Agent": "WriteWorkload/1.0"}
        )
        with urllib.request.urlopen(req, timeout=5.0) as resp:
            status_code = resp.getcode()
            success = 200 <= status_code < 300
    except urllib.error.HTTPError as e:
        status_code = e.code
    except Exception:
        status_code = 0

    end_time = time.time()
    return {
        "seq": seq,
        "uuid": task_id,
        "start_time": start_time,
        "end_time": end_time,
        "status_code": status_code,
        "success": success
    }

def main():
    parser = argparse.ArgumentParser(description="Continuous Write Workload Generator")
    parser.add_argument("--url", type=str, default="http://localhost:5003/api/tasks", help="Task API endpoint")
    parser.add_argument("--rate", type=int, default=50, help="Write RPS")
    parser.add_argument("--duration", type=int, default=30, help="Duration in seconds")
    parser.add_argument("--output-manifest", type=str, default="scripts/write_manifest.json", help="Output manifest file")

    args = parser.parse_args()
    total_writes = args.rate * args.duration
    interval = 1.0 / float(args.rate)
    
    print(f"[WriteWorkload] Target: {args.url} | Rate: {args.rate} writes/sec | Duration: {args.duration}s")
    
    manifest = []
    base_time = time.time() + 0.1
    
    with ThreadPoolExecutor(max_workers=20) as executor:
        futures = []
        for seq in range(1, total_writes + 1):
            target_time = base_time + seq * interval
            now = time.time()
            if target_time > now:
                time.sleep(target_time - now)
            futures.append(executor.submit(send_write_task, args.url, seq))
            
        for f in futures:
            manifest.append(f.result())

    os.makedirs(os.path.dirname(os.path.abspath(args.output_manifest)), exist_ok=True)
    with open(args.output_manifest, "w") as f:
        json.dump(manifest, f, indent=2)

    successful_writes = [m for m in manifest if m["success"]]
    print(f"[WriteWorkload] Submitted {len(manifest)} writes. Successful HTTP responses: {len(successful_writes)}/{len(manifest)}")

if __name__ == "__main__":
    main()

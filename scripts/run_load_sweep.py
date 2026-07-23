#!/usr/bin/env python3
"""
Load-Level Sweep Benchmarker (RPS Scaling vs Downtime & Latency)
Task Manager Blue-Green Deployment Project
"""

import argparse
import csv
import json
import os
import subprocess
import sys
import time

RPS_LEVELS = [200, 500, 1000, 2000, 4000]

def main():
    parser = argparse.ArgumentParser(description="Load-Level Sweep Benchmarker")
    parser.add_argument("--url", type=str, default="http://localhost/", help="Target URL")
    parser.add_argument("--duration", type=int, default=20, help="Duration per load point in seconds")
    parser.add_argument("--output-csv", type=str, default="scripts/load_sweep_results.csv", help="Output sweep CSV")

    args = parser.parse_args()
    os.makedirs(os.path.dirname(os.path.abspath(args.output_csv)), exist_ok=True)
    
    sweep_results = []
    
    print(f"[Load Sweep] Sweeping target RPS across {RPS_LEVELS} during Blue-Green switches...")

    with open(args.output_csv, "w", newline="") as f:
        writer = csv.writer(f)
        writer.writerow(["target_rps", "client_downtime_ms", "latency_p50_ms", "latency_p95_ms", "latency_p99_ms", "success_rate_pct"])
        
        for rps in RPS_LEVELS:
            output_tmp = f"scripts/sweep_tmp_{rps}.json"
            print(f"\n[Load Sweep] Testing Load Level: {rps} RPS...")
            
            # Launch load generator
            gen_proc = subprocess.Popen([
                sys.executable, "scripts/load_generator.py",
                "--url", args.url,
                "--rate", str(rps),
                "--duration", str(args.duration),
                "--output-summary", output_tmp
            ])
            
            time.sleep(4)
            # Trigger Blue-Green switch
            subprocess.run(["ansible-playbook", "-i", "ansible/inventory/hosts.yml", "ansible/deploy.yml"], check=False)
            
            gen_proc.wait()
            
            if os.path.exists(output_tmp):
                with open(output_tmp, "r") as tf:
                    summary = json.load(tf)
                os.remove(output_tmp)
                
                dt_ms = summary.get("client_observed_downtime_ms", 0.0)
                p50 = summary.get("latency_p50_ms", 0.0)
                p95 = summary.get("latency_p95_ms", 0.0)
                p99 = summary.get("latency_p99_ms", 0.0)
                tot = summary.get("total_requests", 1)
                succ = summary.get("success_count", 0)
                succ_pct = (succ / tot) * 100.0 if tot > 0 else 0.0

                writer.writerow([rps, dt_ms, p50, p95, p99, succ_pct])
                f.flush()
                print(f"[Load Sweep] {rps} RPS -> Downtime: {dt_ms:.2f} ms | P95: {p95:.2f} ms | Success: {succ_pct:.1f}%")
            
            time.sleep(3)

    print(f"\n[Load Sweep] Completed. Results written to {args.output_csv}")

if __name__ == "__main__":
    main()

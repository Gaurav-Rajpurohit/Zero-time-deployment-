#!/usr/bin/env python3
"""
Automated Randomized Statistical Trial Runner (N=20 Replications)
Task Manager Blue-Green Deployment Project
"""

import argparse
import csv
import json
import os
import random
import subprocess
import sys
import time

STRATEGIES = ["Recreate", "Rolling", "BlueGreen", "Canary"]

def execute_trial(strategy: str, trial_idx: int, target_url: str, rps: int, duration: int) -> float:
    print(f"\n[Trial Runner] Starting Trial #{trial_idx} for Strategy: {strategy}")
    output_summary = f"scripts/trial_tmp_{trial_idx}.json"
    
    # 1. Launch load generator in background
    load_proc = subprocess.Popen([
        sys.executable, "scripts/load_generator.py",
        "--url", target_url,
        "--rate", str(rps),
        "--duration", str(duration),
        "--output-summary", output_summary
    ])
    
    time.sleep(5)  # Wait for steady state
    
    # 2. Trigger strategy deployment
    if strategy == "Recreate":
        subprocess.run(["ansible-playbook", "-i", "ansible/inventory/hosts.yml", "ansible/deploy.yml", "-e", "strategy=recreate"], check=False)
    elif strategy == "Rolling":
        subprocess.run(["docker", "compose", "-f", "docker/docker-compose.rolling.yml", "restart"], check=False)
    elif strategy == "BlueGreen":
        subprocess.run(["ansible-playbook", "-i", "ansible/inventory/hosts.yml", "ansible/deploy.yml"], check=False)
    elif strategy == "Canary":
        subprocess.run(["ansible-playbook", "-i", "ansible/inventory/hosts.yml", "ansible/deploy.yml", "-e", "strategy=canary"], check=False)

    load_proc.wait()
    
    downtime_ms = 0.0
    if os.path.exists(output_summary):
        with open(output_summary, "r") as f:
            data = json.load(f)
            downtime_ms = data.get("client_observed_downtime_ms", 0.0)
        os.remove(output_summary)
        
    print(f"[Trial Runner] Trial #{trial_idx} ({strategy}) Client Downtime: {downtime_ms:.2f} ms")
    return downtime_ms

def main():
    parser = argparse.ArgumentParser(description="Automated Statistical Trial Runner")
    parser.add_argument("--trials", type=int, default=20, help="Number of trials per strategy (N)")
    parser.add_argument("--url", type=str, default="http://localhost/", help="Target URL")
    parser.add_argument("--rate", type=int, default=500, help="Target RPS")
    parser.add_argument("--duration", type=int, default=20, help="Duration per trial in seconds")
    parser.add_argument("--output-csv", type=str, default="scripts/results_matrix.csv", help="Output matrix CSV file")

    args = parser.parse_args()
    
    # Build randomized trial queue
    trial_queue = []
    for s in STRATEGIES:
        for t in range(1, args.trials + 1):
            trial_queue.append((s, t))

    random.seed(1337)
    random.shuffle(trial_queue)
    
    print(f"[Suite] Initializing {len(trial_queue)} randomized benchmark trials across {len(STRATEGIES)} strategies (N={args.trials})...")
    
    results = []
    os.makedirs(os.path.dirname(os.path.abspath(args.output_csv)), exist_ok=True)
    
    with open(args.output_csv, "w", newline="") as f:
        writer = csv.writer(f)
        writer.writerow(["trial_id", "strategy", "downtime_ms", "target_rps"])
        
        for idx, (strategy, trial_num) in enumerate(trial_queue, 1):
            dt_ms = execute_trial(strategy, idx, args.url, args.rate, args.duration)
            writer.writerow([idx, strategy, dt_ms, args.rate])
            f.flush()
            time.sleep(2)  # Cooldown

    print("\n[Suite] All trials completed. Invoking Statistical Analysis Engine...")
    subprocess.run([sys.executable, "scripts/analyze_results.py", "--csv", args.output_csv])

if __name__ == "__main__":
    main()

#!/usr/bin/env python3
"""
Resource Overhead Profiler (Single Stack vs Blue-Green Dual Stack)
Task Manager Blue-Green Deployment Project
"""

import argparse
import json
import os
import subprocess
import sys

def parse_mem_mb(mem_str: str) -> float:
    try:
        val_str = mem_str.split('/')[0].strip()
        if "GiB" in val_str:
            return float(val_str.replace("GiB", "").strip()) * 1024.0
        elif "MiB" in val_str:
            return float(val_str.replace("MiB", "").strip())
        elif "KiB" in val_str:
            return float(val_str.replace("KiB", "").strip()) / 1024.0
        elif "B" in val_str:
            return float(val_str.replace("B", "").strip()) / (1024.0 * 1024.0)
    except Exception:
        pass
    return 0.0

def parse_cpu_perc(cpu_str: str) -> float:
    try:
        return float(cpu_str.replace("%", "").strip())
    except Exception:
        return 0.0

def profile_running_containers() -> dict:
    cmd = ["docker", "stats", "--no-stream", "--format", "{{.Name}},{{.CPUPerc}},{{.MemUsage}}"]
    res = subprocess.run(cmd, capture_output=True, text=True)
    if res.returncode != 0:
        return {}

    lines = res.stdout.strip().split("\n")
    containers = []
    total_cpu = 0.0
    total_mem_mb = 0.0

    for line in lines:
        if not line.strip():
            continue
        parts = line.split(",")
        if len(parts) >= 3:
            c_name = parts[0].strip()
            cpu_pct = parse_cpu_perc(parts[1])
            mem_mb = parse_mem_mb(parts[2])
            
            containers.append({
                "container": c_name,
                "cpu_percent": cpu_pct,
                "mem_mb": mem_mb
            })
            total_cpu += cpu_pct
            total_mem_mb += mem_mb

    return {
        "container_count": len(containers),
        "total_cpu_percent": total_cpu,
        "total_mem_mb": total_mem_mb,
        "containers": containers
    }

def main():
    parser = argparse.ArgumentParser(description="Resource Profiler")
    parser.add_argument("--output-json", type=str, default="scripts/resource_profile.json", help="Output summary file")
    args = parser.parse_args()

    profile = profile_running_containers()
    
    print("\n" + "="*50)
    print("        SYSTEM RESOURCE OVERHEAD PROFILE")
    print("="*50)
    print(f" Active Containers       : {profile.get('container_count', 0)}")
    print(f" Total CPU Footprint (%) : {profile.get('total_cpu_percent', 0.0):.2f}%")
    print(f" Total Memory Footprint  : {profile.get('total_mem_mb', 0.0):.2f} MB")
    print("="*50 + "\n")

    os.makedirs(os.path.dirname(os.path.abspath(args.output_json)), exist_ok=True)
    with open(args.output_json, "w") as f:
        json.dump(profile, f, indent=2)

if __name__ == "__main__":
    main()

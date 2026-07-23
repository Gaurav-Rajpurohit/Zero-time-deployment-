#!/usr/bin/env python3
"""
High-Precision Coordinated-Omission-Aware Load Generator & Downtime Analyzer
Task Manager Blue-Green Deployment Project
"""

import argparse
import csv
import json
import math
import os
import sys
import time
import urllib.request
import urllib.error
from concurrent.futures import ThreadPoolExecutor
from typing import List, Dict, Any, Tuple

class LoadGenerator:
    def __init__(self, target_url: str, rate: int, duration: int, threads: int = 20):
        self.target_url = target_url
        self.rate = rate  # Target requests per second (RPS)
        self.duration = duration  # Test duration in seconds
        self.threads = threads
        self.results: List[Dict[str, Any]] = []

    def _worker_request(self, scheduled_time: float) -> Dict[str, Any]:
        start_time = time.time()
        # Coordinated Omission: latency relative to scheduled time
        co_delay_ms = (start_time - scheduled_time) * 1000.0
        
        status_code = 0
        error_type = "none"
        latency_ms = 0.0

        try:
            req = urllib.request.Request(
                self.target_url,
                headers={"User-Agent": "PrecisionLoadGenerator/1.0", "Accept": "*/*"}
            )
            with urllib.request.urlopen(req, timeout=5.0) as resp:
                end_time = time.time()
                status_code = resp.getcode()
                latency_ms = (end_time - scheduled_time) * 1000.0
                if not (200 <= status_code < 300):
                    error_type = "http_5xx" if status_code >= 500 else "http_4xx"
        except urllib.error.HTTPError as e:
            end_time = time.time()
            status_code = e.code
            latency_ms = (end_time - scheduled_time) * 1000.0
            error_type = "http_5xx" if status_code >= 500 else "http_4xx"
        except urllib.error.URLError as e:
            end_time = time.time()
            status_code = 0
            latency_ms = (end_time - scheduled_time) * 1000.0
            error_type = "connection_refused"
        except Exception as e:
            end_time = time.time()
            status_code = 0
            latency_ms = (end_time - scheduled_time) * 1000.0
            error_type = "timeout_or_reset"

        return {
            "scheduled_time": scheduled_time,
            "start_time": start_time,
            "end_time": end_time,
            "status_code": status_code,
            "latency_ms": max(0.0, latency_ms),
            "co_delay_ms": max(0.0, co_delay_ms),
            "error_type": error_type,
            "is_success": 200 <= status_code < 300
        }

    def run(self) -> List[Dict[str, Any]]:
        total_requests = self.rate * self.duration
        interval = 1.0 / float(self.rate) if self.rate > 0 else 0.01
        
        print(f"[LoadGen] Target: {self.target_url} | Target RPS: {self.rate} | Duration: {self.duration}s | Total Reqs: {total_requests}")
        
        scheduled_times = []
        base_time = time.time() + 0.1  # Warmup buffer
        
        for i in range(total_requests):
            scheduled_times.append(base_time + i * interval)

        self.results = []
        start_bench = time.time()
        
        with ThreadPoolExecutor(max_workers=self.threads) as executor:
            futures = []
            for sched in scheduled_times:
                # Sleep until scheduled time
                now = time.time()
                sleep_dur = sched - now
                if sleep_dur > 0:
                    time.sleep(sleep_dur)
                futures.append(executor.submit(self._worker_request, sched))

            for f in futures:
                self.results.append(f.result())

        elapsed = time.time() - start_bench
        actual_rps = len(self.results) / elapsed if elapsed > 0 else 0
        print(f"[LoadGen] Benchmark completed in {elapsed:.2f}s (Actual RPS: {actual_rps:.1f})")
        return self.results

def analyze_results(results: List[Dict[str, Any]], switch_time: float = None) -> Dict[str, Any]:
    if not results:
        return {}

    # Sort results by end time
    sorted_res = sorted(results, key=lambda x: x["end_time"])
    
    total_reqs = len(sorted_res)
    successes = [r for r in sorted_res if r["is_success"]]
    failures = [r for r in sorted_res if not r["is_success"]]
    
    conn_errors = [r for r in failures if r["error_type"] in ("connection_refused", "timeout_or_reset")]
    http_errors = [r for r in failures if r["error_type"] in ("http_5xx", "http_4xx")]

    # Calculate largest contiguous downtime window
    max_downtime_ms = 0.0
    current_window_start = None
    current_window_end = None
    
    for r in sorted_res:
        if not r["is_success"]:
            if current_window_start is None:
                current_window_start = r["scheduled_time"]
            current_window_end = r["end_time"]
        else:
            if current_window_start is not None:
                duration_ms = (current_window_end - current_window_start) * 1000.0
                if duration_ms > max_downtime_ms:
                    max_downtime_ms = duration_ms
                current_window_start = None
                current_window_end = None
                
    if current_window_start is not None:
        duration_ms = (current_window_end - current_window_start) * 1000.0
        if duration_ms > max_downtime_ms:
            max_downtime_ms = duration_ms

    latencies = sorted([r["latency_ms"] for r in sorted_res])
    def get_percentile(data: List[float], p: float) -> float:
        if not data:
            return 0.0
        idx = int(math.ceil((p / 100.0) * len(data))) - 1
        return data[max(0, min(idx, len(data) - 1))]

    p50 = get_percentile(latencies, 50)
    p95 = get_percentile(latencies, 95)
    p99 = get_percentile(latencies, 99)

    return {
        "total_requests": total_reqs,
        "success_count": len(successes),
        "failure_count": len(failures),
        "conn_error_count": len(conn_errors),
        "http_error_count": len(http_errors),
        "client_observed_downtime_ms": max_downtime_ms,
        "latency_p50_ms": p50,
        "latency_p95_ms": p95,
        "latency_p99_ms": p99,
        "mean_latency_ms": sum(latencies) / len(latencies) if latencies else 0.0
    }

def main():
    parser = argparse.ArgumentParser(description="Precision Load Generator & Downtime Analyzer")
    parser.add_argument("--url", type=str, default="http://localhost/", help="Target URL")
    parser.add_argument("--rate", type=int, default=500, help="Target RPS")
    parser.add_argument("--duration", type=int, default=30, help="Duration in seconds")
    parser.add_argument("--threads", type=int, default=50, help="Thread pool size")
    parser.add_argument("--output-json", type=str, default="", help="Path to save raw JSON results")
    parser.add_argument("--output-summary", type=str, default="", help="Path to save summary JSON")

    args = parser.parse_args()
    gen = LoadGenerator(args.url, args.rate, args.duration, args.threads)
    raw = gen.run()
    summary = analyze_results(raw)

    print("\n" + "="*50)
    print("      PRECISION DOWNTIME ANALYSIS SUMMARY")
    print("="*50)
    print(f" Total Requests          : {summary['total_requests']}")
    print(f" Successful (2xx)        : {summary['success_count']}")
    print(f" Failed Requests         : {summary['failure_count']}")
    print(f" Connection Errors       : {summary['conn_error_count']}")
    print(f" HTTP 5xx/4xx Errors     : {summary['http_error_count']}")
    print(f" Client Downtime (ms)    : {summary['client_observed_downtime_ms']:.2f} ms")
    print(f" Latency P50             : {summary['latency_p50_ms']:.2f} ms")
    print(f" Latency P95             : {summary['latency_p95_ms']:.2f} ms")
    print(f" Latency P99             : {summary['latency_p99_ms']:.2f} ms")
    print("="*50 + "\n")

    if args.output_json:
        os.makedirs(os.path.dirname(os.path.abspath(args.output_json)), exist_ok=True)
        with open(args.output_json, "w") as f:
            json.dump(raw, f, indent=2)

    if args.output_summary:
        os.makedirs(os.path.dirname(os.path.abspath(args.output_summary)), exist_ok=True)
        with open(args.output_summary, "w") as f:
            json.dump(summary, f, indent=2)

if __name__ == "__main__":
    main()

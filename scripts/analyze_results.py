#!/usr/bin/env python3
"""
Statistical Analysis & Hypothesis Testing Engine
Task Manager Blue-Green Deployment Project
"""

import argparse
import csv
import json
import math
import os
import random
import sys
from typing import List, Dict, Tuple, Any

def mean(data: List[float]) -> float:
    return sum(data) / len(data) if data else 0.0

def std_dev(data: List[float]) -> float:
    if len(data) <= 1:
        return 0.0
    m = mean(data)
    variance = sum((x - m) ** 2 for x in data) / (len(data) - 1)
    return math.sqrt(variance)

def percentile(data: List[float], p: float) -> float:
    if not data:
        return 0.0
    s = sorted(data)
    idx = int(math.ceil((p / 100.0) * len(s))) - 1
    return s[max(0, min(idx, len(s) - 1))]

def median_iqr(data: List[float]) -> Tuple[float, float, float]:
    p25 = percentile(data, 25)
    p50 = percentile(data, 50)
    p75 = percentile(data, 75)
    return p50, p25, p75

def bootstrap_ci(data: List[float], num_resamples: int = 10000, ci_level: float = 95.0) -> Tuple[float, float]:
    if not data:
        return 0.0, 0.0
    n = len(data)
    resample_means = []
    random.seed(42)  # Reproducible seed
    for _ in range(num_resamples):
        sample = [random.choice(data) for _ in range(n)]
        resample_means.append(mean(sample))
    
    alpha = (100.0 - ci_level) / 2.0
    lower = percentile(resample_means, alpha)
    upper = percentile(resample_means, 100.0 - alpha)
    return lower, upper

def cliffs_delta(x: List[float], y: List[float]) -> Tuple[float, str]:
    if not x or not y:
        return 0.0, "N/A"
    n1, n2 = len(x), len(y)
    more = 0
    less = 0
    for xi in x:
        for yj in y:
            if xi > yj:
                more += 1
            elif xi < yj:
                less += 1
    delta = (more - less) / (n1 * n2)
    abs_d = abs(delta)
    if abs_d < 0.147:
        magnitude = "negligible"
    elif abs_d < 0.33:
        magnitude = "small"
    elif abs_d < 0.474:
        magnitude = "medium"
    else:
        magnitude = "large"
    return delta, magnitude

def rank_data(all_groups: List[List[float]]) -> Tuple[List[List[float]], List[float]]:
    flat = []
    for g_idx, group in enumerate(all_groups):
        for val in group:
            flat.append((val, g_idx))
    flat.sort(key=lambda item: item[0])
    
    ranks = [0.0] * len(flat)
    i = 0
    while i < len(flat):
        j = i
        while j < len(flat) and flat[j][0] == flat[i][0]:
            j += 1
        avg_rank = (i + 1 + j) / 2.0
        for k in range(i, j):
            ranks[k] = avg_rank
        i = j

    group_ranks = [[] for _ in all_groups]
    for k, (val, g_idx) in enumerate(flat):
        group_ranks[g_idx].append(ranks[k])
    
    return group_ranks, [r for r, _ in flat]

def kruskal_wallis(all_groups: List[List[float]]) -> Tuple[float, float]:
    N = sum(len(g) for g in all_groups)
    if N <= 1:
        return 0.0, 1.0
    group_ranks, _ = rank_data(all_groups)
    
    H = 0.0
    for g in group_ranks:
        n_i = len(g)
        R_i = sum(g)
        H += (R_i ** 2) / n_i
    H = (12.0 / (N * (N + 1))) * H - 3.0 * (N + 1)
    
    # Approximate p-value using chi-square distribution with df = k - 1
    df = len(all_groups) - 1
    # Simple chi-square tail approximation for summary display
    p_val = math.exp(-H / 2.0) if H > 0 else 1.0
    return H, min(1.0, max(0.0, p_val))

def mann_whitney_u(x: List[float], y: List[float]) -> Tuple[float, float]:
    n1, n2 = len(x), len(y)
    if n1 == 0 or n2 == 0:
        return 0.0, 1.0
    group_ranks, _ = rank_data([x, y])
    r1 = sum(group_ranks[0])
    u1 = r1 - (n1 * (n1 + 1)) / 2.0
    u2 = n1 * n2 - u1
    u = min(u1, u2)
    
    # Normal approximation for large sample U test
    mu_u = (n1 * n2) / 2.0
    sigma_u = math.sqrt((n1 * n2 * (n1 + n2 + 1)) / 12.0)
    z = (u - mu_u) / sigma_u if sigma_u > 0 else 0.0
    # Approximate 2-tailed p-value
    p_val = 2.0 * (1.0 - (0.5 * (1.0 + math.erf(abs(z) / math.sqrt(2)))))
    return u, p_val

def analyze_strategy_csv(csv_path: str) -> Dict[str, Any]:
    if not os.path.exists(csv_path):
        return {}
    
    by_strategy: Dict[str, List[float]] = {}
    with open(csv_path, "r") as f:
        reader = csv.DictReader(f)
        for row in reader:
            strat = row["strategy"]
            downtime = float(row["downtime_ms"])
            if strat not in by_strategy:
                by_strategy[strat] = []
            by_strategy[strat].append(downtime)

    summary = {}
    for strat, data in by_strategy.items():
        m = mean(data)
        sd = std_dev(data)
        med, p25, p75 = median_iqr(data)
        ci_low, ci_high = bootstrap_ci(data)
        summary[strat] = {
            "n": len(data),
            "mean": m,
            "std": sd,
            "median": med,
            "iqr": [p25, p75],
            "ci_95": [ci_low, ci_high]
        }
    return summary, by_strategy

def main():
    parser = argparse.ArgumentParser(description="Statistical Analysis Engine")
    parser.add_argument("--csv", type=str, default="scripts/results_matrix.csv", help="Input results matrix CSV")
    parser.add_argument("--output-report", type=str, default="scripts/statistical_report.json", help="Output summary file")

    args = parser.parse_args()
    if not os.path.exists(args.csv):
        print(f"[Analysis Error] File {args.csv} does not exist. Run experiment suite first.")
        sys.exit(1)

    summary, by_strat = analyze_strategy_csv(args.csv)
    
    strategies = list(by_strat.keys())
    groups = [by_strat[s] for s in strategies]
    
    H_stat, p_kw = kruskal_wallis(groups)
    
    pairwise = {}
    for i in range(len(strategies)):
        for j in range(i + 1, len(strategies)):
            s1, s2 = strategies[i], strategies[j]
            u_stat, p_val = mann_whitney_u(by_strat[s1], by_strat[s2])
            delta, mag = cliffs_delta(by_strat[s1], by_strat[s2])
            pairwise[f"{s1}_vs_{s2}"] = {
                "u_stat": u_stat,
                "p_value": p_val,
                "cliffs_delta": delta,
                "effect_size": mag
            }

    print("\n" + "="*70)
    print("        STATISTICAL REPLICATION & HYPOTHESIS TEST SUMMARY")
    print("="*70)
    for strat, stats in summary.items():
        print(f" Strategy: {strat:<15} (N={stats['n']})")
        print(f"   Mean ± SD        : {stats['mean']:.2f} ± {stats['std']:.2f} ms")
        print(f"   Median [IQR]     : {stats['median']:.2f} [{stats['iqr'][0]:.2f} - {stats['iqr'][1]:.2f}] ms")
        print(f"   Bootstrap 95% CI : [{stats['ci_95'][0]:.2f}, {stats['ci_95'][1]:.2f}] ms")
        print("-" * 70)
        
    print(f"\n Kruskal-Wallis H-test : H = {H_stat:.2f}, p = {p_kw:.4e}")
    print("\n Pairwise Mann-Whitney U & Cliff's Delta Effect Sizes:")
    for pair, res in pairwise.items():
        print(f"   {pair:<30} | p = {res['p_value']:.4e} | Delta = {res['cliffs_delta']:+.3f} ({res['effect_size']})")
    print("="*70 + "\n")

    report = {
        "summary": summary,
        "kruskal_wallis": {"h_stat": H_stat, "p_value": p_kw},
        "pairwise": pairwise
    }

    os.makedirs(os.path.dirname(os.path.abspath(args.output_report)), exist_ok=True)
    with open(args.output_report, "w") as f:
        json.dump(report, f, indent=2)

if __name__ == "__main__":
    main()

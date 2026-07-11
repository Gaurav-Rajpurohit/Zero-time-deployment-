#!/usr/bin/env python3
# ══════════════════════════════════════════════════════════════════
# scripts/generate-graphs.py — Milestone 14: Visual Results
# ══════════════════════════════════════════════════════════════════
#
# Generates 4 graphs comparing Traditional vs Blue-Green deployment:
#   1. Failed Requests (bar chart)
#   2. Measured Downtime (bar chart)
#   3. Success Rate (bar chart)
#   4. Deployment Strategy Summary (combined)
#
# USAGE:
#   python3 scripts/generate-graphs.py
#
# REQUIRES: matplotlib, pip install matplotlib
# ══════════════════════════════════════════════════════════════════

import os
import re
import sys

try:
    import matplotlib
    matplotlib.use('Agg')  # non-interactive backend
    import matplotlib.pyplot as plt
    import matplotlib.patches as mpatches
    import numpy as np
except ImportError:
    print("❌ matplotlib not found. Install with: pip install matplotlib")
    sys.exit(1)

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
RESULTS_DIR = os.path.join(SCRIPT_DIR, "results")
GRAPHS_DIR  = os.path.join(SCRIPT_DIR, "graphs")
os.makedirs(GRAPHS_DIR, exist_ok=True)

# ── Parse result files ────────────────────────────────────────────
def parse_results(filepath):
    """Parse wrk_report.lua output from a results file."""
    defaults = {
        "total": 0, "success": 0, "failed": 0,
        "success_rate": 0.0, "throughput": 0.0, "downtime_ms": 0.0
    }
    if not os.path.exists(filepath):
        print(f"  ⚠ Results file not found: {filepath}")
        return defaults

    content = open(filepath).read()
    def extract(pattern, default=0.0):
        m = re.search(pattern, content)
        return float(m.group(1)) if m else default

    return {
        "total":        int(extract(r"Total Requests\s*:\s*(\d+)")),
        "success":      int(extract(r"Successful.*:\s*(\d+)")),
        "failed":       int(extract(r"Failed.*:\s*(\d+)")),
        "success_rate": extract(r"Success Rate\s*:\s*([\d.]+)"),
        "throughput":   extract(r"Avg Throughput\s*:\s*([\d.]+)"),
        "downtime_ms":  extract(r"Measured Downtime\s*:\s*([\d.]+)"),
    }

trad = parse_results(os.path.join(RESULTS_DIR, "traditional.txt"))
bg   = parse_results(os.path.join(RESULTS_DIR, "bluegreen.txt"))

# Use sample data if results are all zeros (for demonstration)
if trad["total"] == 0 and bg["total"] == 0:
    print("  ℹ No result files found — using sample demonstration data.")
    trad = {"total": 85000, "success": 71500, "failed": 13500,
            "success_rate": 84.12, "throughput": 4250.0, "downtime_ms": 3176.5}
    bg   = {"total": 85420, "success": 85420, "failed": 0,
            "success_rate": 100.0, "throughput": 4271.0, "downtime_ms": 0.0}

# ── Colour palette ────────────────────────────────────────────────
BLUE_CLR  = "#2563eb"
GREEN_CLR = "#16a34a"
RED_CLR   = "#dc2626"
GREY_CLR  = "#6b7280"
BG_CLR    = "#0f172a"
TEXT_CLR  = "#f1f5f9"

plt.rcParams.update({
    "figure.facecolor": BG_CLR,
    "axes.facecolor":   BG_CLR,
    "text.color":       TEXT_CLR,
    "axes.labelcolor":  TEXT_CLR,
    "xtick.color":      TEXT_CLR,
    "ytick.color":      TEXT_CLR,
    "axes.edgecolor":   "#334155",
    "grid.color":       "#1e293b",
    "font.family":      "monospace",
})

labels = ["Traditional", "Blue-Green"]
x = np.arange(len(labels))
bar_w = 0.5

# ══════════════════════════════════════════════════════════════════
# GRAPH 1: Failed Requests
# ══════════════════════════════════════════════════════════════════
fig, ax = plt.subplots(figsize=(8, 5))
bars = ax.bar(labels,
              [trad["failed"], bg["failed"]],
              color=[RED_CLR, GREEN_CLR], width=bar_w, edgecolor="#334155")
ax.set_title("Failed Requests During Deployment", fontsize=14, pad=15, fontweight="bold")
ax.set_ylabel("Failed Requests (count)")
ax.grid(axis="y", alpha=0.3)
for bar, val in zip(bars, [trad["failed"], bg["failed"]]):
    ax.text(bar.get_x() + bar.get_width()/2, bar.get_height() + max(trad["failed"],1)*0.02,
            f"{int(val):,}", ha="center", va="bottom", fontweight="bold", fontsize=12)
plt.tight_layout()
out = os.path.join(GRAPHS_DIR, "1_failed_requests.png")
plt.savefig(out, dpi=150, bbox_inches="tight")
plt.close()
print(f"  ✅ Saved: {out}")

# ══════════════════════════════════════════════════════════════════
# GRAPH 2: Measured Downtime
# ══════════════════════════════════════════════════════════════════
fig, ax = plt.subplots(figsize=(8, 5))
bars = ax.bar(labels,
              [trad["downtime_ms"], bg["downtime_ms"]],
              color=[RED_CLR, GREEN_CLR], width=bar_w, edgecolor="#334155")
ax.set_title("Measured Downtime During Deployment", fontsize=14, pad=15, fontweight="bold")
ax.set_ylabel("Downtime (milliseconds)")
ax.grid(axis="y", alpha=0.3)
for bar, val in zip(bars, [trad["downtime_ms"], bg["downtime_ms"]]):
    label = f"{val:.2f} ms" if val > 0 else "0 ms\n(ZERO!)"
    ax.text(bar.get_x() + bar.get_width()/2, bar.get_height() + max(trad["downtime_ms"],1)*0.02,
            label, ha="center", va="bottom", fontweight="bold", fontsize=11)
plt.tight_layout()
out = os.path.join(GRAPHS_DIR, "2_downtime_ms.png")
plt.savefig(out, dpi=150, bbox_inches="tight")
plt.close()
print(f"  ✅ Saved: {out}")

# ══════════════════════════════════════════════════════════════════
# GRAPH 3: Success Rate
# ══════════════════════════════════════════════════════════════════
fig, ax = plt.subplots(figsize=(8, 5))
bars = ax.bar(labels,
              [trad["success_rate"], bg["success_rate"]],
              color=[RED_CLR, GREEN_CLR], width=bar_w, edgecolor="#334155")
ax.set_title("Request Success Rate During Deployment", fontsize=14, pad=15, fontweight="bold")
ax.set_ylabel("Success Rate (%)")
ax.set_ylim(0, 110)
ax.axhline(y=100, color=GREEN_CLR, linestyle="--", alpha=0.5, label="100% target")
ax.grid(axis="y", alpha=0.3)
ax.legend(facecolor=BG_CLR)
for bar, val in zip(bars, [trad["success_rate"], bg["success_rate"]]):
    ax.text(bar.get_x() + bar.get_width()/2, bar.get_height() + 1,
            f"{val:.2f}%", ha="center", va="bottom", fontweight="bold", fontsize=12)
plt.tight_layout()
out = os.path.join(GRAPHS_DIR, "3_success_rate.png")
plt.savefig(out, dpi=150, bbox_inches="tight")
plt.close()
print(f"  ✅ Saved: {out}")

# ══════════════════════════════════════════════════════════════════
# GRAPH 4: Summary Dashboard (2x2)
# ══════════════════════════════════════════════════════════════════
fig, axes = plt.subplots(2, 2, figsize=(14, 10))
fig.suptitle("Blue-Green vs Traditional Deployment — Performance Summary",
             fontsize=16, fontweight="bold", y=0.98)

metrics = [
    ("Failed Requests",    [trad["failed"],       bg["failed"]],       "count", [RED_CLR, GREEN_CLR]),
    ("Downtime (ms)",      [trad["downtime_ms"],  bg["downtime_ms"]],  "ms",    [RED_CLR, GREEN_CLR]),
    ("Success Rate (%)",   [trad["success_rate"], bg["success_rate"]], "%",     [RED_CLR, GREEN_CLR]),
    ("Throughput (req/s)", [trad["throughput"],   bg["throughput"]],   "req/s", [BLUE_CLR, GREEN_CLR]),
]

for ax, (title, vals, unit, colors) in zip(axes.flat, metrics):
    bars = ax.bar(labels, vals, color=colors, width=0.5, edgecolor="#334155")
    ax.set_title(title, fontweight="bold", pad=10)
    ax.set_ylabel(unit)
    ax.grid(axis="y", alpha=0.3)
    for bar, val in zip(bars, vals):
        fmt = f"{val:.2f}" if isinstance(val, float) else f"{int(val):,}"
        ax.text(bar.get_x() + bar.get_width()/2,
                bar.get_height() + max(vals[0], vals[1], 1) * 0.02,
                fmt, ha="center", va="bottom", fontweight="bold", fontsize=10)

plt.tight_layout()
out = os.path.join(GRAPHS_DIR, "4_summary_dashboard.png")
plt.savefig(out, dpi=150, bbox_inches="tight")
plt.close()
print(f"  ✅ Saved: {out}")

print(f"\n  📊 All graphs saved to: {GRAPHS_DIR}/")
print("  View them with: xdg-open scripts/graphs/")

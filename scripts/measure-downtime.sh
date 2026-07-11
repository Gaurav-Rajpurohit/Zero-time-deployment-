#!/bin/bash
# ══════════════════════════════════════════════════════════════════
# scripts/measure-downtime.sh — Milestone 12: Downtime Measurement
# ══════════════════════════════════════════════════════════════════
#
# FULL AUTOMATED EXPERIMENT:
#   1. Starts wrk load test (1000 req/sec target)
#   2. Waits 5 seconds (baseline traffic established)
#   3. Triggers `make deploy` (Blue → Green switch mid-traffic)
#   4. wrk continues running during the entire deployment
#   5. Reports total requests, failed requests, and measured downtime
#
# USAGE:
#   ./scripts/measure-downtime.sh
#
# REQUIRES:
#   - wrk     (sudo apt install wrk)
#   - ansible (pip install ansible)
#   - Blue environment running: make up-blue
#   - Nginx proxy running: make nginx-up
# ══════════════════════════════════════════════════════════════════

set -e

SCRIPT_DIR="$(dirname "$0")"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
LUA_SCRIPT="$SCRIPT_DIR/wrk_report.lua"
RESULTS_FILE="$SCRIPT_DIR/downtime_results.txt"

TARGET_URL="http://127.0.0.1"
THREADS=4
CONCURRENCY=50
DURATION=30s     # Total wrk duration (deployment happens at T+5s)
BASELINE_WAIT=5  # Seconds before triggering deployment

# ── Pre-flight checks ─────────────────────────────────────────────
echo "══════════════════════════════════════════════════"
echo "  DOWNTIME MEASUREMENT EXPERIMENT"
echo "  Task Manager — Blue-Green Deployment"
echo "══════════════════════════════════════════════════"

if ! command -v wrk &> /dev/null; then
  echo "❌ wrk not found. Install with: sudo apt install wrk"
  exit 1
fi

if ! command -v ansible-playbook &> /dev/null; then
  echo "❌ ansible-playbook not found. Install with: pip install ansible"
  exit 1
fi

HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" "$TARGET_URL" || echo "000")
if [ "$HTTP_CODE" != "200" ]; then
  echo "❌ Nginx not responding on port 80 (HTTP $HTTP_CODE)"
  echo "   Ensure: make up-blue && make nginx-up"
  exit 1
fi

echo ""
echo "  ✅ Pre-flight checks passed."
echo "  📡 Starting load test for ${DURATION} at ${CONCURRENCY} concurrent connections..."
echo "  ⏱  Blue-Green switch will trigger in ${BASELINE_WAIT}s"
echo ""

# ── Start wrk in background ───────────────────────────────────────
wrk -t"$THREADS" -c"$CONCURRENCY" -d"$DURATION" -s "$LUA_SCRIPT" "$TARGET_URL" > "$RESULTS_FILE" 2>&1 &
WRK_PID=$!

echo "  [T+0s] wrk started (PID $WRK_PID)..."
sleep "$BASELINE_WAIT"

# ── Trigger Blue-Green deployment ────────────────────────────────
echo "  [T+${BASELINE_WAIT}s] 🚀 Triggering Blue-Green deployment..."
cd "$PROJECT_ROOT"
ansible-playbook ansible/deploy.yml -i ansible/inventory/hosts.yml \
  --extra-vars "ansible_ssh_pipelining=true" \
  -q 2>&1 | tail -5 &
ANSIBLE_PID=$!

echo "  [T+${BASELINE_WAIT}s] Deployment running (Ansible PID $ANSIBLE_PID)..."

# ── Wait for wrk to finish ────────────────────────────────────────
wait "$WRK_PID" 2>/dev/null || true
echo ""
echo "══════════════════════════════════════════════════"
cat "$RESULTS_FILE"
echo ""
echo "  📄 Full results saved to: $RESULTS_FILE"
echo "══════════════════════════════════════════════════"

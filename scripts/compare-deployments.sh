#!/bin/bash
# ══════════════════════════════════════════════════════════════════
# scripts/compare-deployments.sh — Milestone 13
# Traditional vs Blue-Green Deployment Comparison
# ══════════════════════════════════════════════════════════════════
#
# EXPERIMENT A — Traditional (in-place) deployment:
#   Start wrk → docker compose down → docker compose up → measure errors
#   Expected: 10-30 seconds of downtime (service is completely down)
#
# EXPERIMENT B — Blue-Green deployment:
#   Start wrk → ansible-playbook deploy.yml → measure errors
#   Expected: ~0ms downtime (Nginx drains connections gracefully)
#
# USAGE:
#   ./scripts/compare-deployments.sh [traditional|bluegreen|both]
#
# REQUIRES: wrk, ansible, docker, make nginx-up && make up-blue first
# ══════════════════════════════════════════════════════════════════

set -e

SCRIPT_DIR="$(dirname "$0")"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
LUA_SCRIPT="$SCRIPT_DIR/wrk_report.lua"
RESULTS_DIR="$SCRIPT_DIR/results"
TARGET_URL="http://127.0.0.1"
THREADS=4
CONCURRENCY=50
DURATION=40s
BASELINE_WAIT=5

mkdir -p "$RESULTS_DIR"

run_traditional() {
  echo ""
  echo "══════════════════════════════════════════════════"
  echo "  EXPERIMENT A: Traditional In-Place Deployment"
  echo "══════════════════════════════════════════════════"
  echo "  1. Starting wrk load test..."
  echo "  2. Will run: docker compose down → docker compose up"
  echo "  3. Expected: service outage of 10-30 seconds"
  echo ""

  # Ensure Blue is running
  cd "$PROJECT_ROOT"
  docker compose -f docker/docker-compose.blue.yml up -d --build 2>/dev/null || true
  sleep 3

  # Start wrk
  wrk -t"$THREADS" -c"$CONCURRENCY" -d"$DURATION" -s "$LUA_SCRIPT" \
    "$TARGET_URL" > "$RESULTS_DIR/traditional.txt" 2>&1 &
  WRK_PID=$!

  sleep "$BASELINE_WAIT"

  echo "  [T+${BASELINE_WAIT}s] Simulating traditional deployment: docker compose down + up..."
  docker compose -f docker/docker-compose.blue.yml down 2>/dev/null || true
  sleep 2
  docker compose -f docker/docker-compose.blue.yml up -d 2>/dev/null || true

  wait "$WRK_PID" 2>/dev/null || true

  echo ""
  echo "  TRADITIONAL DEPLOYMENT RESULTS:"
  cat "$RESULTS_DIR/traditional.txt"
  echo "  📄 Saved to: $RESULTS_DIR/traditional.txt"
}

run_bluegreen() {
  echo ""
  echo "══════════════════════════════════════════════════"
  echo "  EXPERIMENT B: Blue-Green Deployment"
  echo "══════════════════════════════════════════════════"
  echo "  1. Starting wrk load test..."
  echo "  2. Will run: ansible-playbook deploy.yml"
  echo "  3. Expected: ~0ms downtime"
  echo ""

  cd "$PROJECT_ROOT"

  # Start wrk
  wrk -t"$THREADS" -c"$CONCURRENCY" -d"$DURATION" -s "$LUA_SCRIPT" \
    "$TARGET_URL" > "$RESULTS_DIR/bluegreen.txt" 2>&1 &
  WRK_PID=$!

  sleep "$BASELINE_WAIT"

  echo "  [T+${BASELINE_WAIT}s] Triggering Blue-Green deployment..."
  ansible-playbook ansible/deploy.yml -i ansible/inventory/hosts.yml -q 2>&1 | tail -5 &

  wait "$WRK_PID" 2>/dev/null || true

  echo ""
  echo "  BLUE-GREEN DEPLOYMENT RESULTS:"
  cat "$RESULTS_DIR/bluegreen.txt"
  echo "  📄 Saved to: $RESULTS_DIR/bluegreen.txt"
}

print_comparison() {
  echo ""
  echo "══════════════════════════════════════════════════"
  echo "  COMPARISON SUMMARY"
  echo "══════════════════════════════════════════════════"
  echo ""
  if [ -f "$RESULTS_DIR/traditional.txt" ]; then
    echo "  [TRADITIONAL] $(grep 'Measured Downtime' "$RESULTS_DIR/traditional.txt" || echo 'N/A')"
    echo "  [TRADITIONAL] $(grep 'Failed' "$RESULTS_DIR/traditional.txt" || echo 'N/A')"
  fi
  echo ""
  if [ -f "$RESULTS_DIR/bluegreen.txt" ]; then
    echo "  [BLUE-GREEN]  $(grep 'Measured Downtime' "$RESULTS_DIR/bluegreen.txt" || echo 'N/A')"
    echo "  [BLUE-GREEN]  $(grep 'Failed' "$RESULTS_DIR/bluegreen.txt" || echo 'N/A')"
  fi
  echo ""
  echo "  📄 Run scripts/generate-graphs.py to visualise results."
  echo "══════════════════════════════════════════════════"
}

MODE="${1:-both}"
case "$MODE" in
  traditional) run_traditional ;;
  bluegreen)   run_bluegreen ;;
  both)        run_traditional; sleep 5; run_bluegreen; print_comparison ;;
  *)           echo "Usage: $0 [traditional|bluegreen|both]"; exit 1 ;;
esac

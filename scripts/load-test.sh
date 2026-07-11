#!/bin/bash
# ══════════════════════════════════════════════════════════════════
# scripts/load-test.sh — Milestone 11: Continuous load testing
# ══════════════════════════════════════════════════════════════════
#
# Sends continuous HTTP traffic using wrk to the Nginx proxy on port 80.
# This script is used in tandem with a Blue-Green deployment to prove
# zero downtime — run this first, then trigger `make deploy`.
#
# USAGE:
#   ./scripts/load-test.sh [duration] [concurrency] [threads]
#
# DEFAULTS:
#   duration    = 30s
#   concurrency = 50
#   threads     = 4
#
# REQUIRES: wrk (sudo apt install wrk)
# ══════════════════════════════════════════════════════════════════

set -e

DURATION="${1:-30s}"
CONCURRENCY="${2:-50}"
THREADS="${3:-4}"
TARGET_URL="http://127.0.0.1"
LUA_SCRIPT="$(dirname "$0")/wrk_report.lua"

# ── Check wrk is installed ─────────────────────────────────────────
if ! command -v wrk &> /dev/null; then
  echo "❌ wrk not found. Install with: sudo apt install wrk"
  exit 1
fi

# ── Check Nginx is up ─────────────────────────────────────────────
HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" "$TARGET_URL" || echo "000")
if [ "$HTTP_CODE" != "200" ]; then
  echo "❌ Nginx proxy is not responding on port 80 (HTTP $HTTP_CODE)"
  echo "   Run: make nginx-up && make up-blue"
  exit 1
fi

echo "══════════════════════════════════════════════════"
echo "  LOAD TEST — Task Manager"
echo "══════════════════════════════════════════════════"
echo "  Target     : $TARGET_URL"
echo "  Duration   : $DURATION"
echo "  Threads    : $THREADS"
echo "  Concurrency: $CONCURRENCY"
echo ""
echo "  ⚡ Traffic is running. To test zero-downtime:"
echo "     Open another terminal and run: make deploy"
echo "══════════════════════════════════════════════════"
echo ""

# ── Run wrk ───────────────────────────────────────────────────────
if [ -f "$LUA_SCRIPT" ]; then
  wrk -t"$THREADS" -c"$CONCURRENCY" -d"$DURATION" -s "$LUA_SCRIPT" "$TARGET_URL"
else
  wrk -t"$THREADS" -c"$CONCURRENCY" -d"$DURATION" "$TARGET_URL"
fi

#!/bin/bash
set -e

echo "========================================================"
echo "    IN-FLIGHT ROLLBACK DATA INTEGRITY TEST"
echo "========================================================"

# 1. Start continuous write workload in background
echo "[Test] Launching background write workload..."
python3 scripts/write_workload.py --rate 20 --duration 20 &
WRITE_PID=$!

sleep 2

# 2. Inject artificial failure into Green healthcheck
echo "[Test] Injecting simulated failure into Green stack..."
docker compose -f docker/docker-compose.green.yml stop task-service-green || true

# 3. Trigger deployment (will fail at health gate and auto-rollback)
echo "[Test] Triggering Ansible deployment (expected to abort and rollback)..."
ansible-playbook -i ansible/inventory/hosts.yml ansible/deploy.yml || echo "[Test] Ansible deployment caught expected failure and executed rollback."

wait $WRITE_PID || true

# 4. Audit DB consistency after rollback
echo "[Test] Auditing DB data integrity post-rollback..."
python3 scripts/audit_db_consistency.py

echo "========================================================"
echo "    ROLLBACK INTEGRITY TEST COMPLETE"
echo "========================================================"

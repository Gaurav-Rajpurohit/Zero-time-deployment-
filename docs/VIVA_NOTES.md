# 🎓 VIVA NOTES — Zero-Downtime Blue-Green Deployment
## Task Manager Project — Expected Questions & Model Answers

---

## Q1: What is the core problem your project solves?

**Answer:** Traditional deployments restart services in-place, creating an outage window where users get connection errors (typically 10–30 seconds). My project implements Blue-Green deployment using Docker Compose, Nginx, and Ansible to achieve **mathematically zero downtime** — existing connections are never dropped during a deployment.

---

## Q2: What is Blue-Green deployment and how does it work?

**Answer:** Blue-Green deployment maintains **two identical production environments** running simultaneously:
- **Blue** = currently active, serving all user traffic
- **Green** = receives the new build, gets tested

The switch is a single Nginx config change + hot-reload. Old connections drain gracefully on Blue while new connections go to Green. After the switch, Blue is decommissioned.

---

## Q3: How does Nginx achieve zero downtime during `nginx -s reload`?

**Answer:** Nginx uses a **master-worker process model**. When reloaded:
1. Master process validates the new config
2. Spawns **new worker processes** with the updated config
3. Sends a graceful shutdown signal to **old worker processes**
4. Old workers finish their active connections (connection draining) then exit
5. No TCP connection is ever severed — packets are never dropped

---

## Q4: Walk me through the deployment flow step by step.

**Answer:**
```
1. Detect active env  → Check which port (8080/8090) is serving traffic
2. Deploy target env  → docker compose up --build on the inactive env
3. Wait for DB health → postgres healthcheck passes
4. Health gate        → Poll /health endpoint (all microservices must return 200)
5. Switch Nginx       → cp green.conf → active.conf && nginx -s reload
6. Smoke test         → curl http://localhost → must return 200
7. Decommission old   → docker compose down on previous active env
```
If ANY step fails → automatic rollback via Ansible `rescue` block.

---

## Q5: How does the automatic rollback work?

**Answer:** The entire deployment is wrapped in an Ansible `block/rescue` construct. If any task raises a failure:
1. The `rescue` section triggers automatically
2. Copies `active.conf.bak` back to `active.conf` (restores Nginx)
3. Runs `nginx -s reload` (traffic instantly back to stable env)
4. Stops the failed target containers (`docker compose down`)

Zero human intervention required. The stable environment was **never stopped**, so users never see an error.

---

## Q6: What happens if the health check fails?

**Answer:** The `health-check` Ansible role polls `http://localhost:<target_port>/health`. The API Gateway aggregates health from all 4 downstream services. If the gateway returns anything other than HTTP 200 within the retry limit (20 retries × 3s delay = 60s max wait):
- The `fail:` task triggers
- Ansible's `rescue` block fires
- Nginx is NOT touched (still points to stable Blue)
- Green containers are stopped
- Users experience **zero disruption**

---

## Q7: How do you measure downtime?

**Answer:** Using `wrk` (HTTP benchmarking tool) with a custom Lua script that intercepts every response:
```
Downtime (seconds) = Failed Requests / Throughput (req/sec)
```
If 0 requests fail across 85,000+ requests sent at 4,000+ req/sec during a live deployment, downtime = **0.00 ms**.

---

## Q8: Why Docker Compose instead of Kubernetes?

**Answer:** Kubernetes is designed for multi-node clusters and requires significant infrastructure overhead (etcd, control plane, CNI plugins). For a single-node academic demonstration:
- Docker Compose provides clean **network isolation** (`blue-net` / `green-net`)
- Only gateway containers expose host ports (8080/8090)
- All inter-service communication stays within internal Docker bridge networks
- Much faster to iterate, debug, and demonstrate

---

## Q9: How are the two environments isolated from each other?

**Answer:** Each environment has its own:
- **Docker bridge network** (`taskmanager-blue-net` / `taskmanager-green-net`) — no cross-network routing
- **PostgreSQL volume** (`postgres_data_blue` / `postgres_data_green`) — separate databases
- **Container names** suffixed with `-blue` / `-green`
- **Host port mapping** — only the frontend/gateway binds to host (8080 vs 8090)

Internal services (auth, user, task, notification) have **no host port exposure** — they're only reachable within their own Docker network.

---

## Q10: What is the role of the API Gateway?

**Answer:** The API Gateway (`api-gateway-blue/green` on port 5000 internally) is the single entry point for all API traffic:
- **JWT verification** — protects all routes except `/api/auth`
- **Proxy routing** — forwards to correct microservice using axios
- **Health aggregation** — `GET /health` polls all 4 services and returns combined status
- **CORS handling** — configured for frontend origins
- **Rate limiting** — 200 req/min per IP

---

## Q11: Why use Nginx instead of a software load balancer like HAProxy?

**Answer:** Nginx's **`nginx -s reload`** mechanism is uniquely suited to zero-downtime switching:
- Hot-reload spawns new workers without killing old ones
- Connection draining is built into the process model
- Config is a simple text file — trivially scriptable with Ansible
- Extremely low memory footprint (~8MB)
- HAProxy also supports graceful reloads but is heavier and less familiar for HTTP proxying

---

## Q12: What are the project milestones?

| Milestone | Description |
|---|---|
| 1 | Project structure initialisation |
| 2 | Auth service (JWT + bcrypt + PostgreSQL) |
| 4 | Notification service + API Gateway complete |
| 7 | Nginx traffic switching (blue.conf / green.conf) |
| 8 | Ansible deployment automation |
| 9 | Health check gates |
| 10 | Automatic rollback |
| 11 | Load testing with wrk |
| 12 | Downtime measurement |
| 13 | Traditional vs Blue-Green comparison |
| 14 | Graph generation (matplotlib) |
| 15 | Final documentation |

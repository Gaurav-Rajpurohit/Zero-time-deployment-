# Task Manager — Zero-Downtime Blue-Green Deployment

A full-stack task management application demonstrating **zero-downtime Blue-Green deployments** using Docker Compose, Nginx, and Ansible automation.

---

## 🏗️ Architecture

```
                        User Traffic (port 80)
                               │
                    ┌──────────▼──────────┐
                    │   Nginx Reverse     │
                    │     Proxy (:80)     │
                    └────┬──────────┬─────┘
                         │          │
               Port 8080 │          │ Port 8090
                         ▼          ▼
               ┌─────────────┐  ┌─────────────┐
               │  BLUE Stack │  │ GREEN Stack  │
               │  (Active)   │  │  (Standby)  │
               │  ─────────  │  │  ─────────  │
               │  API GW     │  │  API GW     │
               │  Auth Svc   │  │  Auth Svc   │
               │  User Svc   │  │  User Svc   │
               │  Task Svc   │  │  Task Svc   │
               │  Notify Svc │  │  Notify Svc │
               │  Frontend   │  │  Frontend   │
               │  PostgreSQL │  │  PostgreSQL │
               └─────────────┘  └─────────────┘
```

---

## 🚀 Quick Start

### 1. Check dependencies
```bash
make init
```

### 2. Build all Docker images
```bash
make build-all
```

### 3. Start Blue environment + Nginx proxy
```bash
make up-blue
make nginx-up
```

### 4. Open the app
```
http://localhost
```

### 5. Run a full Blue-Green deployment
```bash
make deploy
```

---

## 📦 Project Structure

```
taskmanager/
├── docker/
│   ├── docker-compose.blue.yml    ← Blue environment (port 8080)
│   ├── docker-compose.green.yml   ← Green environment (port 8090)
│   └── init-db.sh                 ← DB initialisation
├── nginx/
│   ├── Dockerfile                 ← Custom Nginx image
│   ├── nginx.conf                 ← Main Nginx config
│   ├── blue.conf                  ← Upstream → Blue (8080)
│   └── green.conf                 ← Upstream → Green (8090)
├── ansible/
│   ├── deploy.yml                 ← Main deployment playbook
│   ├── inventory/hosts.yml        ← Localhost inventory
│   ├── vars/config.yml            ← Deployment variables
│   └── roles/
│       ├── deploy-blue/           ← Start Blue containers
│       ├── deploy-green/          ← Start Green containers
│       ├── health-check/          ← Health gate (fail = abort)
│       ├── switch-traffic/        ← Hot-reload Nginx
│       └── rollback/              ← Auto-restore on failure
├── services/
│   ├── api-gateway/               ← Node.js API Gateway (:5000)
│   ├── auth-service/              ← JWT auth (:5001)
│   ├── user-service/              ← User management (:5002)
│   ├── task-service/              ← Task CRUD (:5003)
│   └── notification-service/      ← Notifications (:5004)
├── frontend/                      ← React/Vite app (:3000)
└── scripts/
    ├── load-test.sh               ← wrk load tester
    ├── measure-downtime.sh        ← Automated downtime measurement
    ├── compare-deployments.sh     ← Traditional vs Blue-Green
    ├── generate-graphs.py         ← Result visualisation
    └── wrk_report.lua             ← Lua downtime counter
```

---

## 🔧 All Make Commands

| Command | Description |
|---|---|
| `make init` | Check all required tools |
| `make build-all` | Build all Docker images |
| `make up-blue` | Start Blue environment |
| `make up-green` | Start Green environment |
| `make nginx-up` | Start Nginx proxy on port 80 |
| `make nginx-down` | Stop Nginx proxy |
| `make down` | Stop all environments |
| `make clean` | Remove all containers and images |
| `make deploy` | Full Blue-Green deployment with health gates |
| `make rollback` | Manual rollback to stable environment |
| `make health-check` | Check health of running environments |

---

## 🔬 Running Experiments

### Measure zero-downtime (Milestone 12)
```bash
# 1. Start Blue + Nginx
make up-blue && make nginx-up

# 2. Run automated measurement (triggers deployment mid-traffic)
./scripts/measure-downtime.sh
```

### Compare Traditional vs Blue-Green (Milestone 13)
```bash
./scripts/compare-deployments.sh both
```

### Generate graphs (Milestone 14)
```bash
python3 scripts/generate-graphs.py
# Graphs saved to: scripts/graphs/
```

---

## 🌐 API Endpoints

| Service | Port | Key Endpoints |
|---|---|---|
| API Gateway | 5000 | `GET /health`, all proxy routes |
| Auth Service | 5001 | `POST /api/auth/register`, `POST /api/auth/login` |
| User Service | 5002 | `GET /api/users/profile` |
| Task Service | 5003 | `GET/POST /api/tasks`, `PATCH /api/tasks/:id` |
| Notification Service | 5004 | `GET /api/notifications` |

---

## 📋 Prerequisites

- Docker & Docker Compose v2
- Ansible (`pip install ansible`)
- Python 3 + matplotlib (`pip install matplotlib`)
- wrk (`sudo apt install wrk`)
- Node.js 20+

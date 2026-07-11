.PHONY: help init build-all up-blue up-green down clean deploy rollback health-check nginx-up nginx-down

help:
	@echo "========================================================"
	@echo "  Task Manager - Zero Downtime Deployment Framework"
	@echo "========================================================"
	@echo ""
	@echo "Infrastructure:"
	@echo "  make init          - Check all dependencies"
	@echo "  make build-all     - Build all Docker images"
	@echo "  make up-blue       - Start Blue environment"
	@echo "  make up-green      - Start Green environment"
	@echo "  make nginx-up      - Start Nginx reverse proxy (port 80)"
	@echo "  make nginx-down    - Stop Nginx reverse proxy"
	@echo "  make down          - Stop all environments"
	@echo "  make clean         - Remove containers and images"
	@echo ""
	@echo "Deployment (Milestones 8-10):"
	@echo "  make deploy        - Run full Blue-Green deployment with health gates"
	@echo "  make rollback      - Manually trigger rollback to stable environment"
	@echo "  make health-check  - Run health check on running environments"
	@echo ""

init:
	@echo "Checking dependencies..."
	@which docker > /dev/null 2>&1 && echo "OK: Docker found" || echo "MISSING: Install Docker"
	@which go > /dev/null 2>&1 && echo "OK: Go found" || echo "MISSING: Install Go"
	@which git > /dev/null 2>&1 && echo "OK: Git found" || echo "MISSING: Install Git"
	@which ansible > /dev/null 2>&1 && echo "OK: Ansible found" || echo "WARNING: Ansible not found - install with: pip install ansible"
	@echo "Done."

build-all:
	@echo "Building all Docker images..."
	docker compose -f docker/docker-compose.blue.yml build
	docker compose -f docker/docker-compose.green.yml build

up-blue:
	@echo "Starting Blue environment..."
	docker compose -f docker/docker-compose.blue.yml up -d

up-green:
	@echo "Starting Green environment..."
	docker compose -f docker/docker-compose.green.yml up -d

nginx-up:
	@echo "Starting Nginx reverse proxy on port 80..."
	docker build -t taskmanager-nginx ./nginx
	docker run -d --name nginx-proxy -p 80:80 --add-host=host.docker.internal:host-gateway taskmanager-nginx
	@echo "Nginx started. Routing traffic to Blue (port 8080) by default."

nginx-down:
	@echo "Stopping Nginx reverse proxy..."
	docker stop nginx-proxy 2>/dev/null || true
	docker rm nginx-proxy 2>/dev/null || true

down:
	@echo "Stopping all environments..."
	docker compose -f docker/docker-compose.blue.yml down 2>/dev/null || true
	docker compose -f docker/docker-compose.green.yml down 2>/dev/null || true

clean:
	@echo "Deep cleaning all environments..."
	docker compose -f docker/docker-compose.blue.yml down --rmi all --volumes 2>/dev/null || true
	docker compose -f docker/docker-compose.green.yml down --rmi all --volumes 2>/dev/null || true

deploy:
	@echo "Running Blue-Green deployment with health gates and auto-rollback..."
	ansible-playbook ansible/deploy.yml -i ansible/inventory/hosts.yml

rollback:
	@echo "Running manual rollback..."
	ansible-playbook ansible/deploy.yml -i ansible/inventory/hosts.yml --tags rollback

health-check:
	@echo "Checking service health..."
	@echo "=== Blue (port 8080) ===" && curl -s http://localhost:8080/health | python3 -m json.tool || echo "Blue not running"
	@echo "=== Green (port 8090) ===" && curl -s http://localhost:8090/health | python3 -m json.tool || echo "Green not running"

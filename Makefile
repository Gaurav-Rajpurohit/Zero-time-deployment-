.PHONY: help init build-all up-blue up-green down clean

help:
	@echo "========================================================"
	@echo "  Task Manager - Zero Downtime Deployment Framework"
	@echo "========================================================"
	@echo ""
	@echo "Available commands:"
	@echo "  make init       - Check all dependencies"
	@echo "  make build-all  - Build all Docker images"
	@echo "  make up-blue    - Start Blue environment"
	@echo "  make up-green   - Start Green environment"
	@echo "  make down       - Stop all containers"
	@echo "  make clean      - Remove containers and images"
	@echo ""

init:
	@echo "Checking dependencies..."
	@which docker > /dev/null 2>&1 && echo "OK: Docker found" || echo "MISSING: Install Docker"
	@which go > /dev/null 2>&1 && echo "OK: Go found" || echo "MISSING: Install Go"
	@which git > /dev/null 2>&1 && echo "OK: Git found" || echo "MISSING: Install Git"
	@which ansible > /dev/null 2>&1 && echo "OK: Ansible found" || echo "WARNING: Ansible not found - install later with: pip install ansible"
	@echo "Done."

build-all:
	@echo "Build targets will be added in later milestones."

up-blue:
	@echo "Blue environment will be configured in later milestones."

up-green:
	@echo "Green environment will be configured in later milestones."

down:
	@echo "Stopping containers..."
	@docker compose down 2>/dev/null || true

clean:
	@echo "Cleaning up..."
	@docker compose down --rmi all --volumes 2>/dev/null || true

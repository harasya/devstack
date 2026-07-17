#!/usr/bin/env bash
# Generate docker-compose.yml from config
# Usage: compose.sh [output_path] [config_path]

set -euo pipefail

OUTPUT="${1:-docker-compose.yml}"
CONFIG="${2:-}"
PROJECTS_DIR="${DEVSTACK_PROJECTS_DIR:-$HOME/Devstack/projects}"
DATA_DIR="${DEVSTACK_DATA_DIR:-$HOME/Devstack/data}"

# Port configuration with defaults
APACHE_PORT="${APACHE_PORT:-8085}"
NGINX_PORT="${NGINX_PORT:-8081}"
MYSQL_PORT="${MYSQL_PORT:-3307}"
MARIADB_PORT="${MARIADB_PORT:-3308}"
MONGODB_PORT="${MONGODB_PORT:-27018}"
REDIS_PORT="${REDIS_PORT:-6380}"
PHPMYADMIN_PORT="${PHPMYADMIN_PORT:-8082}"
MAILPIT_UI_PORT="${MAILPIT_UI_PORT:-8025}"
MAILPIT_SMTP_PORT="${MAILPIT_SMTP_PORT:-1025}"
PROXY="${DEVSTACK_PROXY:-traefik}"

# PHP versions enabled
PHP_VERSIONS="${PHP_VERSIONS:-8.3}"

cat > "$OUTPUT" <<COMPOSEEOF
version: "3.8"

services:
COMPOSEEOF

# Traefik (default proxy) — disabled: the Devstack app's built-in Rust proxy
# handles .test routing on port 80/8080. Traefik would conflict on port 80 and
# requires /var/run/docker.sock which doesn't exist on macOS Podman.
if [ "$PROXY" = "traefik-legacy" ]; then
  cat >> "$OUTPUT" <<TRAEFIK
  traefik:
    image: traefik:latest
    container_name: devstack-traefik
    ports:
      - "\${TRAEFIK_HTTP:-80}:80"
      - "\${TRAEFIK_HTTPS:-443}:443"
    volumes:
      - ./configs/traefik:/etc/traefik
      - /var/run/docker.sock:/var/run/docker.sock:ro
    restart: unless-stopped
TRAEFIK
fi

# Apache + PHP
for version in $PHP_VERSIONS; do
  # Strip dots (8.3 → 83)
  v="${version//./}"
  cat >> "$OUTPUT" <<APACHE
  php-${version}-apache:
    image: php:${version}-apache
    container_name: devstack-php-${version}-apache
    ports:
      - "${APACHE_PORT}:80"
    volumes:
      - ${PROJECTS_DIR}:/var/www
    environment:
      - APACHE_DOCUMENT_ROOT=/var/www
    restart: unless-stopped
APACHE
done

# MySQL
cat >> "$OUTPUT" <<MYSQL
  mysql:
    image: mysql:8.4
    container_name: devstack-mysql
    ports:
      - "${MYSQL_PORT}:3306"
    volumes:
      - ${DATA_DIR}/mysql:/var/lib/mysql
    environment:
      MYSQL_ROOT_PASSWORD: devstack
      MYSQL_USER: devstack
      MYSQL_PASSWORD: devstack
    restart: unless-stopped
MYSQL

# phpMyAdmin
cat >> "$OUTPUT" <<PHPMA
  phpmyadmin:
    image: phpmyadmin:latest
    container_name: devstack-phpmyadmin
    ports:
      - "${PHPMYADMIN_PORT}:80"
    environment:
      PMA_HOST: mysql
      PMA_PORT: 3306
      UPLOAD_LIMIT: 256M
    restart: unless-stopped
PHPMA

# Redis
cat >> "$OUTPUT" <<REDIS
  redis:
    image: redis:7-alpine
    container_name: devstack-redis
    ports:
      - "${REDIS_PORT}:6379"
    volumes:
      - ${DATA_DIR}/redis:/data
    restart: unless-stopped
REDIS

echo "Generated: $OUTPUT"

#!/usr/bin/env bash
set -eu
umask 077
if [[ ! -e .env ]]; then
  for key in DB_PASS APP_PASS ADMIN_PASS TOKEN; do
    echo "$key=$(openssl rand -hex 24)"
  done > .env
  echo "LOCAL_UID=$(id -u)" >> .env
  echo "LOCAL_GID=$(id -g)" >> .env
fi
mkdir -p registros
echo "Configuración local lista."

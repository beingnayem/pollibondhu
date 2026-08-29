#!/bin/sh
set -eu

sed "s/__PORT__/${PORT}/g" /etc/nginx/conf.d/render.conf.template > /etc/nginx/conf.d/render.conf

uvicorn app.main:app --host 127.0.0.1 --port 8000 --workers "${WEB_CONCURRENCY:-2}" &
api_pid=$!

shutdown() {
  kill -TERM "$nginx_pid" 2>/dev/null || true
  kill -TERM "$api_pid" 2>/dev/null || true
  wait "$nginx_pid" 2>/dev/null || true
  wait "$api_pid" 2>/dev/null || true
  exit "${1:-0}"
}

nginx -g 'daemon off;' &
nginx_pid=$!
trap 'shutdown 0' INT TERM
set +e
wait "$nginx_pid"
exit_code=$?
set -e
shutdown "$exit_code"

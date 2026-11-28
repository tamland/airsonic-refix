#!/bin/sh
set -e
case "${LOCALE:-}" in
  *[!a-zA-Z0-9-]*) export LOCALE= ;;
esac
envsubst < /env.js.template > /var/www/html/env.js
if [ -z "${SERVER_URL:-}" ]; then
  exec "$@"
fi

node /opt/refix/server/index.mjs &
preferences_pid=$!
"$@" &
nginx_pid=$!
trap 'kill "$nginx_pid" "$preferences_pid" 2>/dev/null || true' TERM INT
status=0
wait -n "$nginx_pid" "$preferences_pid" || status=$?
kill "$nginx_pid" "$preferences_pid" 2>/dev/null || true
wait || true
exit "$status"

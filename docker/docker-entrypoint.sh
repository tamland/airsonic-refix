#!/bin/sh
set -e
case "${LOCALE:-}" in
  *[!a-zA-Z0-9-]*) export LOCALE= ;;
esac
envsubst < /env.js.template > /var/www/html/env.js
exec "$@"

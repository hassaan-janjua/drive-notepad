#!/bin/sh
set -e
cd /usr/src/app
node server.js &
exec nginx -g 'daemon off;'

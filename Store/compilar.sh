#!/bin/sh
set -eu
cd "$(dirname "$0")"
(cd frontend && npm ci && npm run build)
mvn clean package
mkdir -p bin
cp servidor/target/veloura.jar bin/

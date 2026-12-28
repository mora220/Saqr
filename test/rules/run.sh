#!/bin/sh
# بيشغّل محاكي Firestore ويجرّب firestore.rules عليه (محتاج Java)
set -e
R="$(cd "$(dirname "$0")/../.." && pwd)"; W="${EMU_DIR:-/tmp/saqr-emu}"; mkdir -p "$W"; cd "$W"
[ -d node_modules/@firebase/rules-unit-testing ] || { npm init -y >/dev/null; npm i @firebase/rules-unit-testing firebase >/dev/null; }
[ -f fs.jar ] || curl -sfo fs.jar https://storage.googleapis.com/firebase-preview-drop/emulator/cloud-firestore-emulator-v1.19.8.jar
cp "$R/test/rules/school.test.mjs" .
java -jar fs.jar --host 127.0.0.1 --port 8085 >emu.log 2>&1 & P=$!; trap 'kill $P' EXIT
for i in $(seq 30); do curl -s http://127.0.0.1:8085 >/dev/null && break; sleep 1; done
node school.test.mjs "$R/firestore.rules"

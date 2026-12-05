#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/../.."

fixture=$(mktemp -d)
device=
service=
cleanup() {
  if [[ -n "$service" ]]; then kill "$service" 2>/dev/null || true; wait "$service" 2>/dev/null || true; fi
  if [[ -n "$device" ]]; then xcrun simctl delete "$device"; fi
  rm -rf "$fixture"
}
trap cleanup EXIT

# Select a runtime compatible with the active SDK. Some runner images have
# platform SDKs without the corresponding downloadable simulator runtime.
sdk=$(xcrun --sdk appletvsimulator --show-sdk-version)
select_runtime() {
  xcrun simctl list runtimes -j | python3 -c '
import json, sys
sdk_major = int(sys.argv[1].split(".")[0])
runtimes = [r for r in json.load(sys.stdin)["runtimes"] if r.get("isAvailable")
            and ".tvOS-" in r["identifier"] and int(r["version"].split(".")[0]) <= sdk_major]
for r in sorted(runtimes, key=lambda r: tuple(map(int, r["version"].split("."))), reverse=True):
    types = [t["identifier"] for t in r.get("supportedDeviceTypes", []) if "Apple-TV" in t["identifier"]]
    device_type = next((t for t in types if "1080p" in t), next(iter(types), "com.apple.CoreSimulator.SimDeviceType.Apple-TV-1080p"))
    print(r["identifier"], device_type)
    break
else:
    sys.exit(1)
' "$sdk"
}
if ! selection=$(select_runtime); then
  xcodebuild -downloadPlatform tvOS
  selection=$(select_runtime)
fi
read -r runtime device_type <<< "$selection"
echo "Exercising $device_type on $runtime"
device=$(xcrun simctl create "Home Display Clock fixture" "$device_type" "$runtime")
xcrun simctl boot "$device"
xcrun simctl bootstatus "$device" -b

# The temporary certificate authority is trusted only by this new simulator.
cat > "$fixture/root.cnf" <<'CERT'
[req]
prompt = no
distinguished_name = name
x509_extensions = ca
[name]
CN = Home Display simulator fixture CA
[ca]
basicConstraints = critical,CA:TRUE
keyUsage = critical,keyCertSign,cRLSign
CERT
openssl req -new -x509 -newkey rsa:2048 -nodes -sha256 -days 2 -config "$fixture/root.cnf" \
  -keyout "$fixture/root.key" -out "$fixture/root.pem" 2>/dev/null
openssl req -new -newkey rsa:2048 -nodes -sha256 -subj '/CN=127.0.0.1' \
  -keyout "$fixture/server.key" -out "$fixture/server.csr" 2>/dev/null
cat > "$fixture/server.ext" <<'CERT'
basicConstraints = critical,CA:FALSE
keyUsage = critical,digitalSignature,keyEncipherment
extendedKeyUsage = serverAuth
subjectAltName = IP:127.0.0.1
CERT
openssl x509 -req -in "$fixture/server.csr" -CA "$fixture/root.pem" -CAkey "$fixture/root.key" \
  -set_serial 2 -days 1 -sha256 -extfile "$fixture/server.ext" -out "$fixture/server.pem"
openssl x509 -in "$fixture/root.pem" -outform DER -out "$fixture/root.cer"
xcrun simctl keychain "$device" add-root-cert "$fixture/root.cer"

node test/simulator-household.mjs "$fixture" &
service=$!
ready=false
for ((i=0; i<30; i++)); do
  kill -0 "$service"
  if curl -fsS --cacert "$fixture/root.pem" https://127.0.0.1:18443/household.json >/dev/null 2>&1; then
    ready=true
    break
  fi
  sleep 1
done
if [[ "$ready" != true ]]; then echo 'Temporary household did not become ready' >&2; exit 1; fi

xcodebuild -project native/AppleTV/HomeDisplayTV.xcodeproj -scheme HomeDisplayTV \
  -configuration Debug -destination "platform=tvOS Simulator,id=$device" \
  -parallel-testing-enabled NO -only-testing:HomeDisplayTVUITests/ClockJourney \
  -derivedDataPath "$fixture/build" HOME_DISPLAY_ORIGIN=https://127.0.0.1:18443 test

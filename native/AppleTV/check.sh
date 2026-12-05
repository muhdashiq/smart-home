#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
out=$(mktemp -d)
trap 'rm -rf "$out"' EXIT
plutil -lint Info.plist HomeDisplayTV.xcodeproj/project.pbxproj
xmllint --noout HomeDisplayTV.xcodeproj/xcshareddata/xcschemes/HomeDisplayTV.xcscheme
# Run with the host SDK. CI separately builds the actual tvOS application.
swiftc -swift-version 5 -module-cache-path "$out/modules" -parse-as-library -typecheck Sources/*.swift
swiftc -swift-version 5 -module-cache-path "$out/modules" -parse-as-library \
  Sources/Display{Contract,Client,Model}.swift Sources/ClockRuntime.swift Tests/ContractCheck.swift -o "$out/check"
"$out/check"

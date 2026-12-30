#!/bin/bash
# bash byg.sh iphoneos ud   (eller iphonesimulator ud -D PROEVE)
set -euo pipefail
cd "$(dirname "$0")"; SDK=$1; UD=$2; shift 2
A="$UD/Traening.app"; mkdir -p "$A"
[ "$SDK" = iphoneos ] && MAAL=arm64-apple-ios15.0 || MAAL="$(uname -m)-apple-ios15.0-simulator"
xcrun -sdk "$SDK" swiftc -O -swift-version 5 -parse-as-library -target "$MAAL" "$@" App.swift Proeve.swift -o "$A/Traening"
cp Info.plist "$A/Info.plist"
cp Ikon60x60@*.png "$A/"
P=(plutil -replace); V=$(xcrun -sdk "$SDK" --show-sdk-version); B=$(xcrun -sdk "$SDK" --show-sdk-build-version)
[ "$SDK" = iphoneos ] && N=iPhoneOS || N=iPhoneSimulator
"${P[@]}" CFBundleSupportedPlatforms -json "[\"$N\"]" "$A/Info.plist"
"${P[@]}" CFBundleIdentifier -string dk.traeningslog.app "$A/Info.plist"
"${P[@]}" DTPlatformName -string "$SDK" "$A/Info.plist"; "${P[@]}" DTPlatformVersion -string "$V" "$A/Info.plist"
"${P[@]}" DTSDKName -string "$SDK$V" "$A/Info.plist"; "${P[@]}" DTPlatformBuild -string "$B" "$A/Info.plist"; "${P[@]}" DTSDKBuild -string "$B" "$A/Info.plist"
"${P[@]}" CFBundleVersion -string "${GITHUB_RUN_NUMBER:-1}" "$A/Info.plist"
plutil -convert binary1 "$A/Info.plist"; printf 'APPL????' > "$A/PkgInfo"

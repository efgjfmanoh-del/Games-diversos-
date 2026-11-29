#!/usr/bin/env bash
set -euo pipefail
for name in EFG_KEYSTORE_BASE64 EFG_KEYSTORE_PASSWORD EFG_KEY_ALIAS EFG_KEY_PASSWORD EXPECTED_CERT; do
  if [[ -z "${!name:-}" ]]; then
    echo "::error::Missing required signing configuration: $name"
    exit 1
  fi
done
umask 077
scratch="$(mktemp -d)"
trap 'rm -rf "$scratch"' EXIT
printf '%s' "$EFG_KEYSTORE_BASE64" | base64 --decode > "$scratch/efg.p12"
keytool -exportcert -storetype PKCS12 -keystore "$scratch/efg.p12" -storepass:env EFG_KEYSTORE_PASSWORD -alias "$EFG_KEY_ALIAS" -file "$scratch/cert.der" >/dev/null
actual="$(sha256sum "$scratch/cert.der" | cut -d' ' -f1)"
[[ "$actual" == "$EXPECTED_CERT" ]] || { echo "::error::Unexpected signing certificate; refusing to sign."; exit 1; }
# Use a disposable signed JAR to confirm private-key access and password.
mkdir "$scratch/check"
printf 'efg-signing-check\n' > "$scratch/check/probe"
jar cf "$scratch/probe.jar" -C "$scratch/check" probe
jarsigner -storetype PKCS12 -keystore "$scratch/efg.p12" -storepass:env EFG_KEYSTORE_PASSWORD -keypass:env EFG_KEY_PASSWORD "$scratch/probe.jar" "$EFG_KEY_ALIAS" >/dev/null
echo "Signing certificate and private-key access verified."

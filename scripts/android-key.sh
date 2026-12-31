#!/usr/bin/env bash
# The key that signs the app. It is made once, on the build server; the repository keeps it only encrypted with the secret APP_KEY_PASSWORD,
# and the site publishes its fingerprint so that Android trusts links of the site to this app and to no other.
set -euo pipefail
if [ "${#APP_KEY_PASSWORD}" -lt 24 ]; then echo "::error::Add the repository secret APP_KEY_PASSWORD, 24 characters or longer"; exit 1; fi
box=resources/android/key.enc list=public/.well-known/assetlinks.json; export APP_KEY_PASSWORD
crypt() { openssl enc -aes-256-cbc -pbkdf2 -iter 2000000 -md sha512 -salt -pass env:APP_KEY_PASSWORD "$@"; }
if [ -f "$box" ]; then crypt -d -in "$box" -out "$APP_KEY_FILE"
else
  keytool -genkeypair -keystore "$APP_KEY_FILE" -storetype PKCS12 -storepass:env APP_KEY_PASSWORD -alias sabaq-time -keyalg RSA -keysize 4096 -validity 12000 -dname "CN=Sabaq-time"
  crypt -in "$APP_KEY_FILE" -out "$box"
fi
mark=$(keytool -list -v -keystore "$APP_KEY_FILE" -storepass:env APP_KEY_PASSWORD -alias sabaq-time | sed -n 's/.*SHA256: *//p' | head -1)
[ "${#mark}" -eq 95 ]
mkdir -p "$(dirname "$list")"
printf '[{"relation":["delegate_permission/common.handle_all_urls"],"target":{"namespace":"android_app","package_name":"kz.sabaqtime.app","sha256_cert_fingerprints":["%s"]}}]\n' "$mark" > "$list"

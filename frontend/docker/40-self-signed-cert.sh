#!/bin/sh
# Runs before nginx starts. If no certificate was mounted into /etc/nginx/certs, make a self-signed one for local use.
# For a real deployment mount a certificate from a real authority at /etc/nginx/certs/tls.crt and tls.key instead.
set -eu

CERT_DIR=/etc/nginx/certs

if [ -s "$CERT_DIR/tls.crt" ] && [ -s "$CERT_DIR/tls.key" ]; then
  echo "TLS certificate found, using it"
  exit 0
fi

echo "No TLS certificate found, generating a self-signed one for localhost (local use only)"
mkdir -p "$CERT_DIR"
openssl req -x509 -newkey rsa:2048 -nodes -days 365 \
  -keyout "$CERT_DIR/tls.key" -out "$CERT_DIR/tls.crt" \
  -subj "/CN=localhost" \
  -addext "subjectAltName=DNS:localhost,IP:127.0.0.1"
chmod 600 "$CERT_DIR/tls.key"

#!/usr/bin/env bash
# Linux x64, Docker Engine. Keep the reports, discard tool and cache.
set -euo pipefail
umask 077
id=$1
revision=$2
work=$(mktemp -d)
trap 'rm -rf -- "$work"' EXIT
mkdir -p test-results/trivy
report=$(mktemp -d "$PWD/test-results/trivy/scan.XXXXXXXX")
(
  cd "$work"
  curl --fail --location --silent --show-error --retry 3 --proto '=https' --tlsv1.2 \
    https://github.com/aquasecurity/trivy/releases/download/v0.76.1/trivy_0.76.1_Linux-64bit.tar.gz -o cli.tar.gz
  echo 'c7cbe3137fb8a48a17574bede3dd6beb16742d1e9772929940fc90082c39d9c0  cli.tar.gz' | sha256sum --check
  tar -xzf cli.tar.gz trivy
  chmod 700 trivy
  printf '{}\n' > config.yaml
  : > ignore
  # Keep network settings, but never inherit scanner filters, tokens or client config.
  while read -r name; do
    case "$name" in
      PATH|HTTPS_PROXY|HTTP_PROXY|NO_PROXY|https_proxy|http_proxy|no_proxy|SSL_CERT_FILE|SSL_CERT_DIR) ;;
      *) export -n "$name" ;;
    esac
  done < <(compgen -e)
  export HOME="$work" TMPDIR="$work"
  scanner=(./trivy --cache-dir "$work/cache")
  "${scanner[@]}" image --image-src docker --config config.yaml --ignorefile ignore --no-progress \
    --scanners vuln --pkg-types os,library --severity UNKNOWN,LOW,MEDIUM,HIGH,CRITICAL \
    --list-all-pkgs --show-suppressed --format json --timeout 10m --output "$report/image.json" "$id"
  "${scanner[@]}" --version --format json > "$report/scanner.json"
)
node verify-inventory.mjs "$report" "$id" "$revision"

#!/bin/bash
# Concourse CI key/parameter generator.
#
# Generates the local key material and the OpenBao (Keeper) parameter values
# for the concourse deployment in this repo. Everything is printed to
# stdout — nothing is written to the repository or left on disk.
#
# Usage:  ./scripts/concourse-keygen.sh
#
# WARNING: re-running this rotates ALL keys (host, worker, session signing).
# Anything deployed with the previous keys must be restarted afterwards.
# Keep the output private — it lands in terminal scrollback and shell
# history if you pipe it into a file.

set -euo pipefail

command -v ssh-keygen >/dev/null || { echo "ssh-keygen not found" >&2; exit 1; }
command -v openssl >/dev/null || { echo "openssl not found" >&2; exit 1; }

KEYDIR="$(mktemp -d)"
trap 'rm -rf "$KEYDIR"' EXIT

echo "Generating Concourse key material (${KEYDIR}, removed on exit)..." >&2

ssh-keygen -t rsa -b 4096 -m PEM -N "" -f "$KEYDIR/host-key" -q
ssh-keygen -t rsa -b 4096 -m PEM -N "" -f "$KEYDIR/worker-key" -q
ssh-keygen -t rsa -b 4096 -m PEM -N "" -f "$KEYDIR/session-signing-key" -q

DB_PASS="$(openssl rand -base64 32)"

hr() { printf '%s\n\n' "$*"; }

hr "======================================================================"
hr "SECRET: secret/dan/concourse/keys"
hr "======================================================================"

show_value() {
  # show_value <property-name> <file-or-string>
  local name="$1" content="$2"
  hr "▶ ${name}"
  hr "----- BEGIN ${name} -----"
  printf '%s\n' "${content}"
  hr "----- END ${name} -----"
}

show_value "host-key" "$(cat "$KEYDIR/host-key")"
show_value "session-signing-key" "$(cat "$KEYDIR/session-signing-key")"
show_value "worker-key" "$(cat "$KEYDIR/worker-key")"
show_value "host-key-pub" "$(cat "$KEYDIR/host-key.pub")"
show_value "worker-key-pub" "$(cat "$KEYDIR/worker-key.pub")"

hr "▶ oidc-client-id"
hr "----- BEGIN oidc-client-id -----"
cat <<'EOF'
<-- paste the Authentik app's Client ID here -->
EOF
hr "----- END oidc-client-id -----"

hr "▶ oidc-client-secret"
hr "----- BEGIN oidc-client-secret -----"
cat <<'EOF'
<-- paste the Authentik app's Client Secret here -->
EOF
hr "----- END oidc-client-secret -----"

hr "======================================================================"
hr "SECRET: secret/dan/concourse/postgres"
hr "======================================================================"

show_value "POSTGRES_HOST" "db-rw.database.svc.cluster.local"
show_value "POSTGRES_USER" "concourse"
show_value "POSTGRES_PASS" "${DB_PASS}"

hr "======================================================================"
hr "AUTHENTIK (auth.goodmanners.services) — create the app first"
hr "======================================================================"

cat <<'EOF'
Reference values to type into Authentik:

  Provider name / app slug : concourse
  Application type         : Confidential
  Issuer mode              : Per application (the default and recommended)
  Issuer (shown to the chart):
    https://auth.goodmanners.services/application/o/concourse

  Redirect URI (exactly):
    https://ci.cloud.danmanners.com/sky/issuer/callback

  Scopes (enable exactly these):
    openid, profile, email, groups

  Groups claim: groups (default; the chart reads this claim)

  Group (create in Authentik's groups admin, add every allowed user):
    Concourse-CI-Admins
    Do not leave it empty: mainTeam.oidc.group=Concourse-CI-Admins
    means only group members can attempt to log into the CI.

  Client ID / Client Secret
    generated on creation. Keep the Client Secret out of git and print it
    into secret/dan/concourse/keys as oidc-client-secret exactly once.
EOF

hr "======================================================================"
hr "WHAT THIS SECURES — and the gotcha on pipeline-config encryption"
hr "======================================================================"

cat <<'EOF'
These keys are consumed by the chart's web/worker components and by the
Kubernetes-credential pipeline credential manager. The web/worker secrets
are synced from OpenBao via ESO (see kubernetes/services/concourse/).

Note on pipeline-config encryption (concourse.web.encryption.enabled):
  it is deliberately OFF. The chart only emits CONCOURSE_ENCRYPTION_KEY
  when `secrets.encryptionKey` is set in values.yaml — committing the real
  key there is not an option, so no key ever reaches the web component.
  If you want it, see the README's "Constraints" section.

Keep this output private. Re-running rotates every key.
EOF

echo "Done." >&2

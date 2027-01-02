# concourse

[Concourse CI](https://concourse-ci.org/) — the open-source continuous
integration platform (web UI, API, workers). Deployed from the
[official Helm chart](https://github.com/concourse/concourse-chart)
(version-pinned in
[`../../applications/concourse.yaml`](../../applications/concourse.yaml)).

| Audience         | URL                                                 |
| ---------------- | --------------------------------------------------- |
| Public (`gwapi`) | `https://ci.cloud.danmanners.com`                   |
| In-cluster web   | `http://concourse.concourse.svc.cluster.local:8080` |

## What gets deployed

| Component          | Notes                                                                                |
| ------------------ | ------------------------------------------------------------------------------------ |
| `concourse-web`    | Web UI + API + worker gateway (1 replica)                                            |
| `concourse-worker` | Worker statefulset (2 replicas, privileged, 20Gi `ceph-block-retain` volume each)    |
| `concourse-main`   | Kubernetes namespace created by the chart for the `main` team's pipeline secrets     |
| `db-init`          | Job that creates the `concourse` role/database on shared `db-rw.database.svc` (CNPG) |

Auth is OIDC against **Authentik** (`auth.goodmanners.services`). Local
basic-auth (`concourse.web.localAuth`) is disabled. The chart also creates
team namespaces (`concourse-<team>`) for pipeline-side Kubernetes secret
lookup; the web SA is granted `get` on those namespaces automatically by the
chart's RBAC.

Secrets are **not** owned by the chart. They are synced from OpenBao by the
`ExternalSecret` resources in this directory.

## What this does NOT cover (deliberately)

- **Artifact storage.** Concourse has no native S3 artifact store — pipelines
  produce artifacts as worker-local volumes, streamed/cached through the web
  nodes (or P2P streaming with `concourse.web.enablep2pVolumeStreaming`).
  The worker volumes are 20Gi `ceph-block-retain` PVCs. If you need S3-ish
  artifacts, do it pipeline-side (e.g. a task that uploads to the shared
  MinIO in terrakube) rather than in the web component.
- **PostgreSQL.** Uses the shared CNPG instance (db-rw.database.svc), not the
  chart's bundled Postgres ("not production-ready" per the chart docs).

## Secrets

All secrets live in OpenBao (`keeper.goodmanners.services`, `homelab-dan`
namespace, `secret/` mount) under `dan/concourse/` and are synced into the
`concourse` namespace by the ExternalSecret resources in this directory
(`openbao-labops` ClusterSecretStore).

| OpenBao path             | K8s secret(s) it produces   | Keys                                                                                        |
| ------------------------ | --------------------------- | ------------------------------------------------------------------------------------------- |
| `dan/concourse/keys`     | `concourse-web`             | `host-key`, `session-signing-key`, `worker-key-pub`, `oidc-client-id`, `oidc-client-secret` |
| `dan/concourse/keys`     | `concourse-worker`          | `host-key-pub`, `worker-key`                                                                |
| `dan/concourse/postgres` | `concourse-web`             | `postgresql-user` (= `POSTGRES_USER`), `postgresql-password` (= `POSTGRES_PASS`)            |
| `dan/concourse/postgres` | `concourse-db-creds`        | `POSTGRES_HOST`, `POSTGRES_USER`, `POSTGRES_PASS`                                           |

### 1. Generate the key material

```bash
./scripts/concourse-keygen.sh
```

The generator prints every Keeper value and the Authentik reference values
to stdout (keys are never written to the repo). Re-running rotates every
key — anything deployed with the old keys must be restarted.

### 2. Create the Authentik app

In `https://auth.goodmanners.services`:

1. Create application **`concourse`** — Client type: **Confidential**
2. Redirect URIs: `https://ci.cloud.danmanners.com/sky/issuer/callback`
   (this is the OIDC connector callback the web component registers —
   `<externalUrl>/sky/issuer` is the dex issuer, and the connector callback
   is its `/callback`)
3. Scopes: keep `openid`, `profile`, `email` (and **`groups`** — the only
   users in the Authentik group `Concourse-CI-Admins` are allowed into the
   main team)
4. Create a group **`Concourse-CI-Admins`** (in Authentik's groups admin) and
   add the users who should be allowed in the CI (`mainTeam.oidc.group:
   Concourse-CI-Admins`). Do not leave the group empty — everyone is then
   rejected.
5. Copy the app's **Client ID** and **Client Secret** into the OpenBao
   secrets below.

### 3. OpenBao secrets

```bash
export VAULT_ADDR=https://keeper.goodmanners.services
export BAO_NAMESPACE=homelab-dan
bao login -method=oidc role=keeper-admin -namespace=homelab-dan

DB_PASS=$(openssl rand -base64 18)

BAO_KEYS_PATH=secret/dan/concourse/keys
bao write $BAO_KEYS_PATH \
  "host-key=$(cat host-key)" \
  "session-signing-key=$(cat session-signing-key)" \
  "worker-key=$(cat worker-key)" \
  "host-key-pub=$(cat host-key.pub)" \
  "worker-key-pub=$(cat worker-key.pub)" \
  "oidc-client-id=<AUTHENTIK_CLIENT_ID>" \
  "oidc-client-secret=<AUTHENTIK_CLIENT_SECRET>"

bao write secret/dan/concourse/postgres \
  "POSTGRES_HOST=db-rw.database.svc.cluster.local" \
  "POSTGRES_USER=concourse" \
  "POSTGRES_PASS=${DB_PASS}"
```

> Do **not** reuse the chart's demo keys — `secrets.create: false` in
> `values.yaml` means the defaults (which are checked into the chart's
> `values.yaml`) will never be deployed, but the ExternalSecrets must exist
> before the first ArgoCD sync.

## One-time setup order

1. **Authentik** app `concourse` (redirect URI) — see §2
2. **OpenBao** secrets — see §3
3. `git push` and let ArgoCD sync. The chart creates the `concourse-main`
   team namespace; `db-init` creates the `concourse` role/database.
4. Visit `https://ci.cloud.danmanners.com` and log in via Authentik.

## Verify

```bash
kubectl get application concourse -n argocd
kubectl get externalsecrets -n concourse
curl --fail https://ci.cloud.danmanners.com/api/v1/info
```

`/api/v1/info` should report `healthy: true`.

## Note on ArgoCD ignoreDifferences

None needed. Secrets are managed by ESO and the chart never owns the web/
worker secrets (`secrets.create: false`). If Concourse rotates the signing
keys (it will never do so on its own), update the OpenBao values and let
ESO refresh.

## Constraints

- **Houdini runtime (accepted risk).** The worker runs with
  `concourse.worker.runtime: houdini` because the cluster nodes are Cilium
  + BPF/netkit with no iptables/netfilter kernel support, which the default
  runtime (containerd-garden-backend) requires for its sandbox firewall.
  Houdini runs pipeline tasks **directly on the host** — no sandboxing, no
  isolation, no network containment. If you want proper sandboxing later,
  switch the runtime to the default and enable iptables/netfilter on the
  nodes first.
- The worker statefulset runs **privileged** containers (default chart
  behavior) — required for pipeline execution; the namespace labels
  enforce that.
- Workers use one PVC each (`ceph-block-retain`, 20Gi). If you need more or
  less, adjust `persistence.worker.size` in `values.yaml`.
- The chart creates team namespaces (e.g. `concourse-main`) for pipeline
  secret lookup. Those are **not** members of ArgoCD's prune set — keep
  them.
- Pipeline-config encryption at rest (`concourse.web.encryption`) is
  deliberately OFF. The chart's web deployment only emits
  `CONCOURSE_ENCRYPTION_KEY` when a truthy `secrets.encryptionKey` is set in
  values.yaml; with ESO-managed secrets we can't honestly satisfy that
  requirement, so the web component never sees the key. If you want it,
  you must: (1) set `secrets.encryptionKey: "managed-externally"` in
  values.yaml (a non-secret marker, **not** the key — the env var still
  points at the web secret's `encryption-key`), (2) put the real base64 key
  in OpenBao under `dan/concourse/keys`, and (3) add the `encryption-key`
  entry back to `externalsecret-web.yaml`. Key rotation then means old +
  new keys side by side (`old-encryption-key`). Until you do that, pipeline
  configs sit in the shared Postgres in plaintext.

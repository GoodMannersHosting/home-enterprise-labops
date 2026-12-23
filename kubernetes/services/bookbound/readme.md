# bookbound

The Bookbound PWA (static nginx SPA, non-root, port 8080) — library tracking,
romance discovery, and a physical library manager. Public-by-design Firebase
config baked into the image at build time; **no secrets**.

## Image

`ghcr.io/danmanners/bookbound:0.2.0` — built from the `bookbound` repo with
the config passed as `--build-arg` (see its README). The app is fully static
and needs no secrets or PVC.

## Namespace

`bookbound` — see `namespace.yaml`. Non-root (uid 101), `readOnlyRootFilesystem`,
`runAsNonRoot`. The wildcard `*.cloud.danmanners.com` cert covers the route
hostname — no new certificate needed.

## Route

`bookbound.cloud.danmanners.com` via `internal-gw` (HTTPS, wildcard cert).
ExternalDNS syncs the record from the HTTPRoute automatically.

Deploy: `kubernetes/applications/bookbound.yaml` (ArgoCD syncs `main`).

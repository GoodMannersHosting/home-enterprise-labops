# bookbound

The Bookbound PWA (static nginx SPA, non-root, port 8080) — library tracking,
romance discovery, and a physical library manager. Public-by-design Firebase
config baked into the image at build time.

## Image

`ghcr.io/danmanners/bookbound:0.2.0` — built from the `bookbound` repo with
the config passed as `--build-arg` (see its README). The package is private,
so the pod pulls via the chart's `imagePullSecrets`.

## Image pull secret

`ghcr-pull` (k8s secret in `bookbound`, type `kubernetes.io/dockerconfigjson`)
is created by ESO from OpenBao (`secret/dan/bookbound/ghcr-pull`,
namespace `homelab-dan`) — see `externalsecret.yaml`. ESO syncs it with a 1h
refresh. To rotate or replace the credential:

    VAULT_ADDR=https://keeper.goodmanners.services \
      bao kv put -namespace=homelab-dan secret/dan/bookbound/ghcr-pull \
        username=<login> password=<new PAT with read:packages>
    # then force a refresh:
    kubectl delete secret -n bookbound ghcr-pull

A dedicated fine-grained PAT with `read:packages` is the recommended
credential — much better than reusing the gh CLI token.

## Namespace

`bookbound` — see `namespace.yaml`. Non-root (uid 101), `runAsNonRoot`. The
wildcard `*.cloud.danmanners.com` cert covers the route hostname — no new
certificate needed.

## Route

`bookbound.cloud.danmanners.com` via the public `gwapi` gateway (HTTPS,
wildcard cert, `https-cloud` listener). ExternalDNS syncs the record from
the HTTPRoute automatically — A record via the gateway target
(`gwapi.cloud.danmanners.com` CNAME chain).

Deploy: `kubernetes/applications/bookbound.yaml` (ArgoCD syncs `main`).

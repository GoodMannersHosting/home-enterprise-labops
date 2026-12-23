# bookbound

The Bookbound PWA (static nginx SPA, non-root, port 8080) — library tracking,
romance discovery, and a physical library manager. Public-by-design Firebase
config baked into the image at build time.

## Images

- `ghcr.io/danmanners/bookbound:0.2.7` — the SPA, built from the `bookbound`
  repo with config passed as `--build-arg` (see its README).
- `ghcr.io/danmanners/bookbound-books:0.1.0` — the worker, built from
  `services/books-proxy/` in the `bookbound` repo (see that dir's Dockerfile).

Both packages are private, so both pods pull via the chart's
`imagePullSecrets`.

## Deploy (one ArgoCD app, two controllers)

One ArgoCD application — `kubernetes/applications/bookbound.yaml` — renders
both controllers from this chart:

- **main** — the public static SPA. Service `bookbound-core` (ClusterIP,
  primary), deployment `bookbound-main`. Routed to
  `bookbound.cloud.danmanners.com` via the `bookbound` HTTPRoute.
- **worker** — the internal Google Books proxy. Service `bookbound-worker`
  (ClusterIP, no route of its own), deployment `bookbound-worker`. The SPA's
  nginx reverse-proxies `/api/books` to it.

Neither controller has a public route of its own. The worker holds the only
Google Books API key in the cluster — env-mounted as `GOOGLE_BOOKS_API_KEY`
from the `books-api-key` secret.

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

## Worker key secret

`books-api-key` (k8s secret in `bookbound`) is created by ESO from OpenBao
(`secret/dan/bookbound/books-api-key`, namespace `homelab-dan`) — see
`externalsecret-books-api-key.yaml`. ESO syncs it with a 1h refresh. To rotate:

    VAULT_ADDR=https://keeper.goodmanners.services \
      bao kv put -namespace=homelab-dan secret/dan/bookbound/books-api-key api_key=<new key>
    # then force a refresh:
    kubectl delete secret -n bookbound books-api-key

Google Cloud Console → enable **Google Books API** → Credentials → API key,
restricted to the Books API. See the bookbound repo README for the worker's
design notes.

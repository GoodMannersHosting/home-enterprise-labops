# bookbound-books

Internal Google Books proxy for the Bookbound app. The app container's nginx
proxies `/api/books` here (same origin — no CORS, no key in the client).

## Image

`ghcr.io/danmanners/bookbound-books:0.1.0` — built from the `services/books-proxy/`
directory of the `bookbound` repo. Image runs as the bun image's non-root user
(uid 1000). ClusterIP-only: no route, no ingress, no public exposure.

## Key

`books-api-key` (k8s secret in `bookbound`) is created by ESO from OpenBao
(`secret/dan/bookbound/books-api-key`, namespace `homelab-dan`) — see
`externalsecret.yaml`. ESO syncs it with a 1h refresh. To rotate:

    VAULT_ADDR=https://keeper.goodmanners.services \
      bao kv put -namespace=homelab-dan secret/dan/bookbound/books-api-key api_key=<new key>
    # then force a refresh:
    kubectl delete secret -n bookbound books-api-key

Google Cloud Console → APIs & Services → Enable **Google Books API** →
Credentials → API key. Keys are free; the key is quota/abuse protection,
not authentication.

## Route

Deliberately none — the app's nginx is the only caller. The app's nginx
config (`build/nginx.conf` in the `bookbound` repo) proxies `/api/books` to
`bookbound-books.bookbound.svc.cluster.local:8080`.

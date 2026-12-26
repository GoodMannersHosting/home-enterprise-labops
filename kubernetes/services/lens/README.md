# lens

[LiteLLM Lens](https://docs.litellm.ai/docs/proxy/lens) (beta) stores and
analyzes agent traces for the [`llm-router`](../llm-router/) gateway. The Helm
chart runs Lens plus a single ClickHouse/Keeper on a 20Gi `ceph-block-retain`
volume, with 14 days of retention.

| Audience | URL |
|----------|-----|
| LAN only (`internal-gw`) | `https://lens.cloud.danmanners.com/ui/` |
| In-cluster | `http://lens.lens.svc.cluster.local:4318` |

## Secrets

Create these before the first sync:

```bash
BAO_NAMESPACE=homelab-dan bao kv put secret/dan/aiml/litellm-lens \
  service-token="$(openssl rand -hex 32)" \
  gateway-secret="$(openssl rand -hex 32)" \
  admin-token="$(openssl rand -hex 32)"
```

`lens-connection` is materialized in both `lens` and `aiml`; restart both
deployments after rotating it. The chart generates the `lens-clickhouse`
password on first sync, and the Argo app ignores later differences so that it
is not regenerated.

## Constraints

- Keep the namespace out of Istio ambient mode: the chart's ClickHouse
  NetworkPolicy only admits TCP 8123, which blocks HBONE on 15008.
- When an admin first opens Lens from LiteLLM, it creates a virtual key with
  access to all proxy models, including the paid hosted ones, and automatic
  analysis sends trace content to the model it selects. Restrict that key and
  choose the analysis model before enabling background analysis.
- Collection defaults to on for every team and key. Change it on the Lens tab
  of a team or virtual key.
- Back up the ClickHouse volume as a whole; payloads and Keeper metadata must
  be restored together.

## Verify

```bash
curl --fail https://lens.cloud.danmanners.com/health/ready
curl -s https://llm.cloud.danmanners.com/lens/service \
  -H "Authorization: Bearer $LITELLM_MASTER_KEY"
```

The second call should report `connected`, `storage_ready` and
`credentials_ready` as `true`.

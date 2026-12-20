# Vendored Istio charts

The istio charts in this directory are vendored from the official
[`istio-1.31.6`](https://github.com/istio/istio/releases/tag/1.31.6)
release bundle (`manifests/charts/`). This repo deploys exactly 1.31.6 — bump
the charts deliberately, not by copying new files in blindly.

**Why vendored:** the upstream chart repository
(`https://istio-release.storage.googleapis.com/charts`) returns `403 Forbidden`,
so ArgoCD cannot resolve `chart: <name>` sources from it. The app in
`kubernetes/applications/istio.yaml` points `path:` at these local chart
directories instead; `helm.valueFiles` paths are unchanged.

## Contents

| Directory | Chart name | Source (in istio-1.31.6 bundle) |
|---|---|---|
| `base/` | `base` | `manifests/charts/base` |
| `istiod/` | `istiod` | `manifests/charts/istio-control/istio-discovery` |
| `cni/` | `cni` | `manifests/charts/istio-cni` |
| `ztunnel/` | `ztunnel` | `manifests/charts/ztunnel` |

## How to update to a new version

1. Download the release bundle for the target version:

   ```sh
   curl -fsSL -o /tmp/istio-dist.tgz \
     "https://github.com/istio/istio/releases/download/<VERSION>/istio-<VERSION>-linux-amd64.tar.gz"
   ```

2. Extract and verify the bundle's SHA against the release page.
3. Copy the four chart directories into this directory, replacing the old ones
   (keep the directory names as-is; `kubernetes/applications/istio.yaml` uses
   these paths).
4. Update `chartVersion` in `kubernetes/applications/istio.yaml`.
5. Render each chart locally before merging:

   ```sh
   helm template base    kubernetes/core/istio-system/charts/base    -f kubernetes/core/istio-system/istio-base.values.yaml
   helm template istiod  kubernetes/core/istio-system/charts/istiod  -f kubernetes/core/istio-system/istiod.values.yaml
   helm template cni     kubernetes/core/istio-system/charts/cni     -f kubernetes/core/istio-system/cni.values.yaml
   helm template ztunnel kubernetes/core/istio-system/charts/ztunnel -f kubernetes/core/istio-system/ztunnel.values.yaml
   ```

6. Merge, then verify in the cluster (istio app + pods).

## License

The charts are from [istio/istio](https://istio.io/), licensed Apache 2.0.
The upstream bundle files include the original Apache 2.0 license in
`LICENSE` at the root of the bundle.

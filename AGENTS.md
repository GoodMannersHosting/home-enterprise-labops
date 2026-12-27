# Good Manners Hosting — Home Enterprise Labops

Kubernetes-based homelab and enterprise lab environment. Multi-node Talos Linux cluster running production-like workloads with comprehensive monitoring, CI/CD,
and identity management.

## Architecture

```mermaid
graph TD
    Cluster[Talos Linux Cluster] --> Core[Cilium CNI + BGP]
    Cluster --> Istio[Istio Service Mesh]
    Cluster --> Ingress[Gateway API + Istio Ingress]

    ArgoCD[ArgoCD] --> Core
    ArgoCD --> Services
    ArgoCD --> CI

    Services --> LiteLLM[LiteLLM Router + Backends]
    LiteLLM --> NVIDIA[nvidia-vllm - RTX 5090]
    LiteLLM --> Intel[intel-glimmer - Arc B70 PRO]
    LiteLLM --> M4Pro[Bonsai/GPTOSS - Mac Mini M4 Pro]
    LiteLLM --> Hosted[Hosted APIs]

    Services --> Games[Valheim/Windrose/Windrose 9A]
    Services --> Monitoring[Alloy -> Mimir/Loki/Tempo + Gatus]
    Services --> Harbor[Harbor Registry]
    Services --> Forgejo[Forgejo CI]

    OpenBao[OpenBao (Keeper)] --> ExternalSecrets[External Secrets]
    ExternalSecrets --> Services

    PowerDNS[PowerDNS Internal DNS] -.-> Ingress
    PowerDNS --> ExternalDNS[ExternalDNS]

    ExternalIdP[Authentik IdP] -.-> OIDC[OIDC Auth]
    ExternalDNS[ExternalDNS] -.-> Cluster
```

## Key Services

| Service | Namespace | Purpose |
|---------|-----------|---------|
| Cilium | kube-system | CNI, BGP, network policies |
| Istio | istio-system | Service mesh, mTLS, ZT |
| ArgoCD | argocd | GitOps continuous deployment |
| Forgejo | forgejo | Git hosting / CI trigger |
| Argo Workflows | argo | CI workflow execution |
| Harbor | harbor | Private container registry |
| CNPG (Postgres) | database | Shared database (LiteLLM, Forgejo, etc.) |
| LiteLLM proxy | aiml | Single OpenAI-compatible endpoint for all LLM backends |
| Lens | lens | Agent tracing for the LLM router (LiteLLM Lens + ClickHouse) |
| nvidia-vllm | aiml | NVIDIA GPU inference (Inkling-2-Mini) |
| intel-glimmer | aiml | Intel iGPU inference (Muse-Glimmer-1.5-30B 3.1bpw) — current Intel path |
| intel-vl | aiml | Intel iGPU inference (Qwen3-VL-8B vision) — parked at `replicas: 0` |
| open-webui | aiml | Chat UI (Ollama-backed) |
| intel-llama | aiml | Intel GPU llama.cpp backend (Recursive Flint) — parked at `replicas: 0` |
| intel-vllm | aiml | Intel GPU vLLM backend (Qwen3.6) — parked at `replicas: 0` |
| PowerDNS | powerdns | Internal authoritative DNS (`cloud.danmanners.com`) |
| External DNS | kube-system | Sync Gateway/Service → PowerDNS |
| Alloy / Mimir / Loki / Tempo | monitoring | Metrics/logs/traces shipped to `*.cloud.witl.xyz` |
| Gatus | gatus | HTTP health monitoring |
| Kopiur | kopiur-system | Scheduled backups (incl. game worlds) |
| Fission | fission | Serverless functions |
| Authentik | sso | External OIDC IdP — identity / SSO (in-cluster services integrate via OIDC) |
| OpenBao | external | Secrets management (`keeper.goodmanners.services`) |
| External Secrets | external-secrets | Syncs OpenBao keys → k8s secrets |
| Terrakube | terrakube | Terraform/OpenTofu run platform (OIDC via DEX + Authentik) |
| Trivy server | security | Malware / CVE scanning |
| Sealed Secrets | sealed-secrets | Legacy secret encryption (being phased out) |

**Games** (gaming namespace): valheim, valheim2, windrose, windrose-9a — Kopiur-backed nightly snapshots.

## LLM Infrastructure

The labops repo hosts the company's self-hosted LLM infrastructure, exposed
behind a single OpenAI-compatible endpoint from the **LiteLLM proxy**
(`kubernetes/services/llm-router/`). Keys and virtual keys are DB-backed
through the `litellm` CNPG database in `database`.

**Backends registered** (see `kubernetes/services/llm-router/models/`):

- **nvidia-vllm** — `vllm-openai` serving **Inkling-2-Mini** (26.4B looped MoE) via `inkling-2-mini` on the RTX 5090 (`quantumleap`). Cost tracking: `$2.39` in / `$2.83` out per 1M tokens ($0.00000239/$0.00000283 per token).
- **intel-glimmer** — llama.cpp SYCL serving **Muse-Glimmer-1.5-30B** Ora **3.1bpw** (mixed per-layer, ~10.7 GB) on the ARC B70 PRO (`intellectual`), 300k total context (2 slots × ~150k), `glimmer.cloud.danmanners.com`. **This owns the Intel device.**
- **intel-vl** — llama.cpp SYCL serving **Qwen3-VL-8B-Instruct** (Q4_K_M) on the ARC B70 PRO, 32k context, `intel-vl.cloud.danmanners.com`. **Parked at `replicas: 0`** — text reasoning moved onto intel-glimmer; parked vision sibling.
- **intel-vllm** — `intel/llm-scaler-vllm` serving **Qwen3.6-35B-A3B** (sym_int4, 114k input / 16k output), registered as `intel-qwen36`. **Parked at `replicas: 0`** — the vLLM rollback for the Intel node.
- **intel-llama** — llama.cpp SYCL serving **Recursive Flint** (39.8B MoE, ~2.5B active) via `unsloth/flint-GGUF:UD-Q3_K_XL`, full 262k context. **Parked at `replicas: 0`**.
- **M4 Pro bare-metal** (Mac Mini, `10.3.0.27`) — `gptoss-llama` (GPT-OSS 20B f16), `apple-foundation`, and `bonsai` (PrismML Bonsai 2 Ternary) via subnet endpoint.
- **Hosted/external** — embed-text (OpenRouter `text-embedding-3-small`), rerank-docs (Cohere rerank-v5.0-fast), transcribe (OpenAI transcribe), media-analysis (OpenRouter `gemini-3.8-flash`), `decision` (OpenAI `gpt-6-luna`), `zai/*` (Z.AI).

Model cost is tracked per token in the `LiteLLMModel` `additional` block; per-model overrides live in `kubernetes/services/llm-router/models/`.

> [!NOTE]
> Rolling back intel-glimmer → intel-vl (or intel-llama): drop one at `replicas: 0` and raise the other **together** — all share the one `gpu.intel.com/xe` device.

## Talos Cluster

The cluster runs Talos Linux (immutable, secure OS) on bare metal. Cluster configuration is managed by **Talos Orchestrator by PostFinance (TOPF)**.

### Node Names

| Node | Role | Hardware/Schematic |
|------|------|--------------------|
| segfault | control-plane | amd64 (amd.yaml) |
| cachecow | control-plane | intel.yaml |
| armstrong | worker | **ARM64** (armstrong.yaml, panfrost) |
| intellectual | worker | Intel iGPU / Arc B70 PRO (intellectual.yaml) — runs intel-glimmer |
| parenttrap | worker | Intel NPU (intel-npu.yaml) |
| quantumleap | worker | NVIDIA GPU (gpu-worker.yaml) — runs nvidia-vllm |
| publicforum | worker | intel.yaml |
| zephyr | worker | intel.yaml |
| rootbeer | worker | intel.yaml |
| threadbare | worker | intel.yaml |

Notes:
- `rampage` (172.21.0.18) is permanently down — not in the cluster.
- `stackover` (172.21.0.13) is decommissioned/commented out in `infrastructure/topf/topf.yaml`.
- The actual live node names are the hardware hostnames (`<name>.homelab.danmanners.com`), not `helo-*` prefixes.

## GitOps Workflow

```bash
# 1. Push changes to this repo
git add . && git commit -m "update..." && git push

# 2. ArgoCD automatically detects and syncs
# ArgoCD watches the repo and applies changes to the cluster

# 3. Monitor sync status
argocd app list
```

## Common Commands

```bash
# Seal a Kubernetes secret (legacy — prefer OpenBao/ESO)
task kubeseal -- path/to/secret.yaml

# View ArgoCD sync status
kubectl get application -n argocd

# Inspect a single app
argocd app get <app-name>

# Check Cilium connectivity
cilium status

# Trigger Argo workflow
argo submit -n cicd --from workflowtemplate/workflow-name

# Access OpenBao
export VAULT_ADDR=https://keeper.goodmanners.services
bao login -method=oidc role=keeper-admin
```

## External Dependencies

This cluster depends on services managed in the **cloud-security-cluster** repo
(Hetzner VPS at goodmanners.services):

- **Identity Provider (IdP)**: Authentik on Hetzner — cluster integrates via OIDC (`auth.goodmanners.services`)
- **Public DNS**: **PowerDNS** (`pdns.goodmanners.services`) is the authoritative resolver for `cloud.danmanners.com` (external-dns writes via the pdns webhook). `goodmanners.services` is a **Route53** zone (hand-managed, not dnsweaver-managed) — the GitHub Pages site (helo.goodmanners.services) lives there
- **AWS KMS**: Used for OpenBao auto-unsealing
- **OpenBao**: Keeper secrets service at keeper.goodmanners.services
- **Observability**: Mimir/Loki/Tempo at `*.cloud.witl.xyz` (Alloy pushes metrics/logs/traces there)

Note: the Cloudflare hostname (`time.cloudflare.com`) appears in TALOS schematics as the **NTP time source**, not as an authoritative DNS.

## Key Design Decisions

1. **GitOps-first**: All state managed through this repo, ArgoCD syncs
2. **Immutable infrastructure**: Talos Linux reduces attack surface
3. **BGP networking**: Cilium with BGP for robust internal routing
4. **Multi-GPU support**: NVIDIA (Inkling-2-Mini) and Intel (Qwen3-VL) backends, plus bare-metal M4 Pro
5. **Cost tracking**: Per-model cost-per-token in `LiteLLMModel` additional blocks
6. **Enterprise-grade CI**: Forgejo + Argo Workflows with Harbor for builds
7. **Separation of concerns**: IdP, DNS, and observability managed externally
8. **Deterministic caches**: LiteLLM exact-cache scoped to team; valkey caches cluster-wide

## Testing

```bash
# Run pre-commit hooks (TruffleHog secret scan)
.venv/bin/pre-commit run

# Build a service (no repo-root kustomization exists)
kustomize build kubernetes/services/<service-name>/

# Verify the site still builds
cd site && npm run build
```

## Secrets

Secrets are managed using **OpenBao** (Vault-compatible) with the External Secrets Operator.
Secret values are stored in OpenBao and synced to Kubernetes secrets via ExternalSecret resources.

- OpenBao server: `keeper.goodmanners.services` (managed by cloud-security-cluster)
- External Secrets Operator: `kubernetes/core/external-secrets/`

Legacy Sealed Secrets (`kubeseal`) are being phased out — use OpenBao/ESO for new secrets.
Seal new secrets using the `kubeseal` task **only** for backwards compatibility.

## Known Issues

- **open-webui (app name `ollama`)**: `syncOptions` sets `ServerSideApply=true`, which makes ArgoCD's `ServerSideApply` dry-run reject the bound PVC on sync and block the app (`ComparisonError: spec is immutable after creation...`). The running pods are unaffected. Same pattern that killed the game apps earlier — drop `ServerSideApply=true` from `kubernetes/applications/ollama.yaml` (and keep `ignoreDifferences: [{jsonPointers: [/spec], kind: PersistentVolumeClaim}]`).
- **Gatus app**: reports `Degraded` health in ArgoCD (route/backend issue — see `kubernetes/core/gatus/`), not a crash loop.

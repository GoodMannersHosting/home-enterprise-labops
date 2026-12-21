export type Status = "working" | "in-progress" | "not-started";

export interface Tool {
  name: string;
  url?: string;
}

export interface Category {
  title: string;
  items: Array<Tool & { status: Status }>;
}

export const categories: Category[] = [
  {
    title: "Infrastructure",
    items: [
      { name: "Talos Linux", url: "https://github.com/siderolabs/talos", status: "working" },
      { name: "Cilium + Hubble", url: "https://github.com/cilium/cilium", status: "working" },
      { name: "Istio", url: "https://istio.io/latest/", status: "working" },
      { name: "CoreDNS", url: "https://github.com/coredns/coredns", status: "working" },
      { name: "Gateway API", url: "https://gateway-api.sigs.k8s.io/", status: "working" },
    ],
  },
  {
    title: "GitOps & Deployment",
    items: [
      { name: "ArgoCD", url: "https://argo-cd.readthedocs.io/en/stable/", status: "working" },
      { name: "Helm", url: "https://helm.sh/", status: "working" },
      { name: "TOPF", url: "https://postfinance.github.io/topf/main/", status: "working" },
      {
        name: "GitHub Action Runner Controller",
        url: "https://github.com/actions/actions-runner-controller",
        status: "working",
      },
    ],
  },
  {
    title: "Networking & DNS",
    items: [
      { name: "External DNS", url: "https://github.com/kubernetes-sigs/external-dns", status: "working" },
    ],
  },
  {
    title: "Security & Identity",
    items: [
      { name: "Cert-Manager", url: "https://cert-manager.io/", status: "working" },
      { name: "Sealed Secrets", url: "https://github.com/bitnami-labs/sealed-secrets", status: "working" },
      { name: "External Secrets Operator", url: "https://github.com/external-secrets/external-secrets", status: "working" },
      { name: "Authentik", url: "https://goauthentik.io/", status: "working" },
      { name: "Validating Admission Policies", url: "https://kubernetes.io/docs/reference/access-authn-authz/validating-admission-policy/", status: "working" },
    ],
  },
  {
    title: "Storage & Data",
    items: [
      { name: "Rook-Ceph", url: "https://rook.io/", status: "working" },
      { name: "Cloud Native Postgres", url: "https://cloudnative-pg.io/", status: "working" },
    ],
  },
  {
    title: "Observability",
    items: [
      { name: "Prometheus Operator", url: "https://github.com/prometheus-operator/prometheus-operator", status: "working" },
      { name: "Alloy", url: "https://grafana.com/oss/alloy/", status: "working" },
      { name: "Gatus", url: "https://gatus.io/", status: "working" },
    ],
  },
  {
    title: "AI / ML Stack",
    items: [
      { name: "Open WebUI", url: "https://github.com/open-webui/open-webui", status: "working" },
      { name: "LiteLLM Operator", url: "https://github.com/home-operations/litellm-operator", status: "working" },
      { name: "LiteLLM Router", url: "https://github.com/GoodMannersHosting/home-enterprise-labops/tree/main/kubernetes/services/llm-router", status: "working" },
      { name: "NVIDIA vLLM", url: "https://github.com/vllm-project/vllm", status: "working" },
      { name: "Intel llama.cpp (intel-vl)", url: "https://github.com/ggml-org/llama.cpp", status: "working" },
    ],
  },
  {
    title: "Other Services",
    items: [
      { name: "Harbor", url: "https://goharbor.io/", status: "working" },
      { name: "Argo Workflows", url: "https://argoproj.github.io/workflows/", status: "working" },
      { name: "Terrakube", url: "https://terrakube.com/", status: "working" },
      { name: "Forgejo", url: "https://forgejo.org/", status: "working" },
      { name: "Fission", url: "https://fission.io/", status: "working" },
      { name: "Valheim Server", status: "working" },
    ],
  },
  {
    title: "In Progress",
    items: [
      { name: "OpenTelemetry", url: "https://opentelemetry.io/", status: "in-progress" },
    ],
  },
  {
    title: "Not Started",
    items: [
      { name: "Mutating Admission Webhooks", url: "https://kubernetes.io/docs/reference/access-authn-authz/mutating-admission-policy/", status: "not-started" },
    ],
  },
];

export interface Decision {
  index: string;
  title: string;
  body: string;
}

export const decisions: Decision[] = [
  {
    index: "01",
    title: "Why TOPF over Proxmox / Cluster API",
    body: "Proxmox and Cluster API are what I wanted to use — a more apt enterprise comparison — but for homelab usage it's far more complexity and effort than it's worth in educational value. TOPF (Talos Orchestrator by PostFinance) on baremetal hardware gives simpler cluster lifecycle management, a GitOps-first approach that aligns with everything else, and less magic with more verbosity and transparency. It fits a homelab learning environment where understanding what's happening matters more than the abstraction.",
  },
  {
    index: "02",
    title: "GPU inference — vLLM + llama.cpp",
    body: "The two GPU backends differ: NVIDIA (RTX 5090) runs vllm/vllm-openai serving Inkling-2-Mini, while Intel (ARC B70 PRO) runs llama.cpp SYCL serving Qwen3-VL-8B-Instruct — the Intel side shares the one gpu.intel.com/xe device, so intel-vl is the current path with intel-llama and intel-vllm both parked at replicas: 0 as rollbacks.",
  },
  {
    index: "03",
    title: "LiteLLM + OpenWebUI for AI tooling",
    body: "This combination gives a production-like AI infrastructure: LiteLLM provides a unified API across multiple model providers (OpenAI, Anthropic, local models) while Open WebUI offers a feature-rich chat interface. Together they simulate what a company would deploy — making it great for learning. (Shout out to @coolguy1771 for getting LiteLLM working and doing a lot of tuning for the NVIDIA models and deployment.)",
  },
  {
    index: "04",
    title: "Why Cilium with BGP",
    body: "Cilium's eBPF-based networking is fast and observable. Adding BGP integration means the cluster can dynamically advertise routes to the rest of the network — which is what you want in an enterprise environment. It's a great way to learn real-world networking concepts.",
  },
];

export interface Elsewhere {
  name: string;
  purpose: string;
}

export const elsewhere: Elsewhere[] = [
  { name: "Authentik", purpose: "Enterprise identity provider with SSO" },
  { name: "OpenBao", purpose: "Secrets management (auto-unsealed via AWS KMS)" },
  { name: "Doco-CD", purpose: "GitOps for Docker Compose stacks" },
  { name: "PowerDNS", purpose: "Authoritative and recursive DNS" },
  { name: "DNSweaver", purpose: "DNS filtering and ad blocking" },
  { name: "Traefik", purpose: "Dynamic ingress with TLS" },
];

export const REPO_URL = "https://github.com/GoodMannersHosting/home-enterprise-labops";
export const CLOUD_SECURITY_URL = "https://github.com/GoodMannersHosting/cloud-security-cluster";
export const EMAIL = "daniel.a.manners@gmail.com";

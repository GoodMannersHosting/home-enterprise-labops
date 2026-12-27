# intel-glimmer (llama.cpp SYCL, Muse-Glimmer-1.5-30B Ora 3.1bpw)

Reasoning model sibling of [`../intel-vl`](../intel-vl), on the same
`gpu.intel.com/xe` device and the same API key. **This owns the device:** the
commit that added it also parks `../intel-vl` at `replicas: 0`, because only
one deployment may hold it on `intellectual`. Qwen3-VL's GGUF stays cached on
its PVC and its `intel-vl` router entry is untouched, so rolling back is the
same two lines reversed — this to 0 and `../intel-vl` to 1 together, never both
1.

## Why this model

`oracomputing/Muse-Glimmer-1.5-30B-Ora-GGUF` publishes a 27.9B-parameter
reasoning model in two quantizations. The **3.1bpw** (10.74 GB weights) hits
**100.1%** average accuracy retention versus the original BF16 model and is
~level with it on every benchmark; the **2.5bpw** (8.88 GB) is 98.9% and
loses 3-4 points on GPQA Diamond / MBPP+. The repo's `--hf-repo` tag is
`3.1bpw`.

All card numbers are **text-only** — the projector for images lives in Unsloth's
`mmproj-Muse-Glimmer-1.5-30B-BF16.gguf` and is not evaluated anywhere on this
card. Vision stays on the router's cloud model (`media-analysis`) until someone
re-adds a vision backend.

## Model

| Item | Value |
| ---- | ----- |
| Hugging Face repo | `oracomputing/Muse-Glimmer-1.5-30B-Ora-GGUF` |
| Weights | `Muse-Glimmer-1.5-30B-Ora-3.1bpw.gguf` (10.74 GB) |
| Quantization | Mixed per-layer — "Ora" allocation, not a single-type quant |
| Vision projector | Not deployed (text-only) |
| Context | `300000` across 2 slots, ≈ **`150,016` per user** (see below) |
| Parallel | `2` (two concurrent users — see below) |
| Image | Same pin as `../intel-vl` (SYCL build for Arc B70 PRO) |
| Sampling | `temp 1.0`, `top-p 0.95`, `top-k 64` |

## About the context size and parallelism

The default context is `300000` total across `--parallel 2`, giving each slot
~150k tokens (~150,016, padded to 256). The card benchmarks at `65536`; nothing
in it tests beyond that. The math for the card's 32 GB Arc B70 PRO shows the
per-slot contexts are fine: full-attention KV at q8_0 is ~6.7 KB/token (13
layers), ~0.9 GB at 131k, ~1.0 GB at 150k, ~6.9 GB at the native 1,048,576
max. The sliding-window layers (39 of 52, window 2048) cost ~40 MB per slot
regardless of context. Don't go to 1M just to get it — a 1M-token prompt is a
very long prefill wait on a single slot, and nothing in the card shows
beyond-65k quality.

**Concurrency matters more than context here.** The `scum` team is 4 people
sharing this one card, so the deployment sets `--parallel 2`: two slots
pre-allocate their slices of the 300k context (~1.1 GB each; ~2.2 GB total),
and the 32 GB card stays within budget with ~13 GB headroom. Two users start
immediately; a 3rd or 4th user queues. Each slot decodes slightly slower as
it shares the card, but requests start instead of queueing. If per-user speed
suffers, options that stay within the same memory shape:

- `--parallel 4` (~17-18 GB) for 4 concurrent users, each with a 75k
  context — the tradeoff to revisit if 3-4 users hit this at once
- `--parallel 1` (~13 GB) for the biggest per-user context (300k) with one user
- `ctx-size 65536` with `--parallel 2` for the card-tested context (~14 GB)

Do not split into a per-user deployment — only one may hold
`gpu.intel.com/xe` on this node.

## Caveats worth a look before merging

- **Do not enable the drafter blindly.** The card reports 1.5×-1.6× (68.9 →
  109.2 tok/s on RTX 4090) via a 1.9 GB DFlash drafter with
  `--spec-type draft-dflash --spec-draft-n-max 4 -ngld 999`. It's the card's
  flagship result, but the drafter has open eval/crash bugs on other platforms
  (Metal/Vulkan/Windows), and it is *not tested on SYCL/Arc*. If you want it,
  flip it on and measure — don't assume the NVIDIA numbers transfer.
- **b11849 vs v1.2.0.** The card is tested against llama.cpp **v1.2.0**
  (2026-12-16). The image here is the same build as `../intel-vl`
  (`b11849`, 2026-10-24), which ships the `muse-glimmer` architecture (added
  upstream 2026-08-10) and DFlash2 support, but predates
  fix-era-2026-12 commits (e.g. "early token crop", "erf GELU", the
  muse-glimmer/spark peg parser fixes). If the model misbehaves on simple
  prompts, bumping the image tag is the first move — not re-tuning the model.
- **Reasoning defaults to `xhigh`.** The template's default is
  `reasoning_effort: xhigh`; the server does not pass `--reasoning-effort`, so
  whatever the template says is what clients see. `low`/`medium`/`high`/`xhigh`
  are supported at the server (`--reasoning-effort low`) or per request
  (`"reasoning_effort": "low"`). Do not set `low` globally without checking
  what the benchmarks used (`xhigh` for the reasoning benchmarks, `low` for
  IFEval).
- **Tool calls.** The card's tool-use benchmark (BFCL) numbers are the
  reason to keep this model in the router at all, and the template is strict
  about `tool_call.function.arguments` being a dict (raises otherwise). Known
  open issue on the llama.cpp side: broken tool_calls on some runs. Keep the
  `--jinja` flag; it's what applies the embedded template.

## Swap / rollback

- This deployment (`intel-glimmer`) parks `../intel-vl`. To roll back: this to
  `replicas: 0` and `../intel-vl` to `replicas: 1`, in the same commit.
  Never run both at 1 — one `gpu.intel.com/xe` device only.
- Rollback of the router entry: `intel-glimmer` model can be removed from the
  team in `llm-router/team.yaml` without touching the deployment.

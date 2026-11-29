# netboot.xyz

PXE boot server (iPXE) for the cluster. The container serves TFTP boot files
plus an NGINX-hosted asset tree and a web configuration UI, exposed on a
LoadBalancer IP. Everything PXE-capable — including legacy BIOS and modern
UEFI boot — is served from this single address.

| Port | Protocol | Purpose |
|------|----------|---------|
| 69 | UDP | TFTP — boot files served from `/config/menus` |
| 80 | TCP | NGINX — live image assets served from `/assets` |
| 3000 | TCP | web configuration UI (menu editor / assets manager) |

Exposed on the **Cilium BGP LoadBalancer** `172.31.0.63`
(declared via `lbipam.cilium.io/ips` in `values.yaml`).

## ⚠️ DHCP is required (external)

This container does **not** serve DHCP. Its dnsmasq runs with `--port=0` so it
only provides TFTP. The LAN's DHCP server must hand out a boot file name and
point `next-server` at the LoadBalancer IP.

On the LAN DHCP server (here: the UniFi gateway at `10.3.0.1`), for each
architecture:

```
# Standard PC BIOS
dhcp-match=set:bios,60,PXEClient:Arch:00000
dhcp-boot=tag:bios,netboot.xyz.kpxe,,172.31.0.63

# 64-bit x86 EFI
dhcp-match=set:efi64,60,PXEClient:Arch:00007
dhcp-boot=tag:efi64,netboot.xyz.efi,,172.31.0.63

# 64-bit x86 EFI (obsolete)
dhcp-match=set:efi64-2,60,PXEClient:Arch:00009
dhcp-boot=tag:efi64-2,netboot.xyz.efi,,172.31.0.63

# 64-bit UEFI for arm64
dhcp-match=set:efi64-3,60,PXEClient:Arch:0000B
dhcp-boot=tag:efi64-3,netboot.xyz-arm64.efi,,172.31.0.63
```

(`172.31.0.63` is the value in `values.yaml` — replace if that changes.)

Other boot files available (baked into the image; see the
[netbootxyz docs](https://github.com/netbootxyz/docker-netbootxyz)):
`netboot.xyz-undionly.kpxe`, `netboot.xyz-legacy.kpxe`,
`netboot.xyz-legacy.efi`, `netboot.xyz-snp.efi`, `netboot.xyz-snponly.efi`,
`netboot.xyz-arm64-snp.efi`, `netboot.xyz-rpi4-snp.efi`.

## Managing the service

- **Web UI** (menu editor / local asset mirror): `http://172.31.0.63:3000`
- **Local asset mirror**: download live ISOs from the web UI with the server
  as the `live_endpoint` (`http://172.31.0.63`). Set the menu
  `live_endpoint` to the server IP (and port 80) so boot clients fetch assets
  locally instead of from github.com.
- **Storage**: `/config` (5Gi — menus + webapp config) and `/assets` (50Gi —
  live images) are retained PVCs on `ceph-block-retain`.
- **Logs**: `kubectl logs -n netbootxyz -l app.kubernetes.io/name=netbootxyz`

## Deploying / updating

ArgoCD watches `main` and selfHeals; push this directory and ArgoCD applies it:

```bash
git add kubernetes/services/netbootxyz kubernetes/applications/netbootxyz.yaml
git commit -m "feat: netbootxyz PXE boot service"
git push
kubectl get application netbootxyz -n argocd
```

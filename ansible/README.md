# Ansible

## Ceph on Rocky Linux 10

Bootstraps a three-node Ceph Umbrella (21.2.x) cluster with cephadm on hosts installed with `../rocky-ks.cfg`, then provisions RBD, CephFS and RGW and puts the dashboard behind Authentik OIDC.

| Host   | Address        | Weekly reboot slot |
|--------|----------------|--------------------|
| ceph-0 | 172.21.9.99    | Thu 02:00 UTC      |
| ceph-1 | 172.21.4.160   | Tue 02:00 UTC      |
| ceph-2 | 172.21.12.116  | Wed 02:00 UTC      |

Monitor addresses are written into the monmap. Reserve these leases in DHCP before bootstrapping.

### Setup

```bash
cd ansible
uv sync
uv run ansible-galaxy collection install -r requirements.yml
export CEPH_OIDC_CLIENT_SECRET="$(bao kv get -field=client_secret <path-to-ceph-oidc-secret>)"
ssh-keyscan 172.21.9.99 172.21.4.160 172.21.12.116   # compare with the console fingerprints, then add to known_hosts
```

### SSH from WSL with 1Password

The 1Password WSL integration works through Windows `ssh.exe` and does not expose a Linux agent socket. `wsl.env` makes Ansible call `ssh.exe` directly, without ControlMaster (unsupported on Windows OpenSSH), and moves files over the SSH session (`transfer_method = piped`) so no `sftp.exe`/`scp.exe` path translation is needed:

```bash
uv run --env-file wsl.env ansible-playbook playbooks/ceph/preflight.yml
```

Host keys come from the Windows `known_hosts`. Plain Linux hosts and CI use `ansible.cfg` alone.

### Run

```bash
uv run ansible-playbook playbooks/ceph/preflight.yml   # read-only checks
uv run ansible-playbook playbooks/ceph/prepare.yml     # repo, packages, /etc/hosts, firewalld
uv run ansible-playbook playbooks/ceph/bootstrap.yml   # cephadm bootstrap on ceph-0, adds ceph-1/2
uv run ansible-playbook playbooks/ceph/osds.yml        # encrypted OSDs from host_vars ceph_osd_devices
uv run ansible-playbook playbooks/ceph/acme.yml        # Let's Encrypt certs via DNS-01 (TSIG/RFC 2136) into cephadm certmgr
uv run ansible-playbook playbooks/ceph/storage.yml     # RBD pool, CephFS volume + MDS + snapshots, RGW realm/zone + TLS + STS
uv run ansible-playbook playbooks/ceph/sso.yml         # mgmt-gateway + oauth2-proxy + dashboard OAuth2 SSO
uv run ansible-playbook playbooks/ceph/status.yml
```

`playbooks/ceph/site.yml` runs all of them in order. Every playbook is safe to re-run.

### What gets configured

- **Packages**: `cephadm` and `ceph-common` from the version-pinned `download.ceph.com/rpm-<ceph_version>/el10` repo, GPG-checked against the Ceph release key (fingerprint pinned). `dnf-automatic` cannot move Ceph past `ceph_version`.
- **Firewall**: the NIC stays in `public` (SSH only, per kickstart). A source-bound `ceph-cluster` zone becomes the default zone, so every port cephadm opens later is reachable only from `ceph_firewall_sources` (public network, cluster network, `ceph_client_sources`).
- **Orchestrator SSH**: a dedicated ed25519 key on ceph-0, authorized for the locked `cephadm` account with `from="<ceph host IPs>"`.
- **Cluster**: msgr2 `secure` mode for all traffic, insecure global_id reclaim disabled, pool deletion disabled, size 3 / min_size 2. Settings are re-enforced on every run.
- **Dashboard**: user `admin`, random password stored at `ansible/.secrets/ceph-dashboard-ceph-0` (git-ignored). The dashboard forces a change on first login.
- **OSDs**: one spec per host, BlueStore with dm-crypt, explicit `/dev/disk/by-id` paths only. The OS disk is always refused. `ceph_osd_zap: true` is required to wipe previously used drives, and drives that already hold an OSD are never zapped.

- **Block**: replicated pools from `ceph_rbd_pools` (size 3, min_size 2, autoscaled), tagged `rbd` and initialized.
- **File**: CephFS volume `ceph_fs_name` with two MDS daemons on `mds`-labelled hosts (one active, one standby).
- **Object**: realm `helo`, master zonegroup `helo` and zone `helo-a`, and the `rgw.s3` daemons on every `rgw`-labelled host. The daemons listen on `:7443` with cephadm-signed certificates, which the dashboard verifies by hostname. Clients use `https://s3.cloud.danmanners.com`, served by a cephadm ingress (haproxy + keepalived) on ceph-1 and ceph-2. The ingress holds VIP `172.21.15.250` on `:443` with the Let's Encrypt certificate, and `*.s3` names give bucket-style URLs.

Modules come from [`ceph.automation`](https://galaxy.ansible.com/ui/repo/published/ceph/automation/), pinned to 1.2.0 and set to `use_cephadm: false` so that they call the host `ceph` CLI rather than starting a `cephadm shell` container for every task.

### OIDC login (Authentik)

The dashboard, Grafana, Prometheus and Alertmanager all sit behind the cephadm `mgmt-gateway` (nginx, TLS 1.2/1.3) on `ceph_mgmt_hosts:ceph_mgmt_port`. Authentication goes through `oauth2-proxy`. The dashboard creates each user on first login from the token's `sub` claim and assigns the dashboard roles named in the `roles` claim.

Authentik is configured by the blueprint `cloud-security-cluster/authentik/blueprints/060-ceph-dashboard-oidc.yaml`. It creates:

- Groups `ceph-admin` (dashboard `administrator`) and `ceph-viewer` (`read-only`). `platform-admin` also maps to `administrator`.
- Scope mapping `ceph`, which emits a top-level `roles` claim.
- A confidential provider, client ID `ceph`, with a strict redirect to `https://ceph.cloud.danmanners.com/oauth2/callback`.
- Application slug `ceph`, issuer `https://auth.goodmanners.services/application/o/ceph/`, restricted by the `ceph-access` policy.

Authentik generates the client secret. Copy it from the provider in the admin UI, store it in OpenBao, and export it as `CEPH_OIDC_CLIENT_SECRET` before running `sso.yml`.

`ceph.cloud.danmanners.com` (dashboard gateway on ceph-0) and `s3.cloud.danmanners.com` (RGW ingress VIP `172.21.15.250`) resolve on the LAN through the `ceph-internal` DNSEndpoint in `kubernetes/core/kube-system/unifi-dns/dnsendpoints.yaml`. Set `ceph_oidc_client_id` and export `CEPH_OIDC_CLIENT_SECRET`. Browsers and S3 clients need only 443: list their networks in `ceph_web_sources` (zone `ceph-web`: SSH and 443). Hosts that speak the Ceph protocol go in `ceph_client_sources` (zone `ceph-cluster`).

Break-glass access: on a `_admin` node, `sudo ceph dashboard sso disable` restores local login for the bootstrap `admin` user.

To trust the gateway and RGW certificates, install the cephadm root CA on clients:
`sudo ceph orch certmgr cert get cephadm_root_ca_cert`.

### Certificates (ACME)

`acme.yml` runs certbot on ceph-0 with the RFC 2136 DNS-01 plugin. The two certificates are:

- `ceph-dashboard`, for `ceph.cloud.danmanners.com`.
- `ceph-s3`, for `s3.cloud.danmanners.com` and `*.s3.cloud.danmanners.com`, served by the RGW ingress.

Challenge records go into dedicated zones `_acme-challenge.{ceph,s3}.cloud.danmanners.com` on keeper's PowerDNS, delegated from the parent zone. Only the TSIG key `ceph-acme` can update them, and no other zone accepts any key (`allow-dnsupdate-from=` empty, `dnsupdate-require-tsig=yes`). Provide the key once with `CEPH_ACME_TSIG_SECRET`. It is written to `/etc/letsencrypt/ceph-rfc2136.ini` (mode 0600).

`certbot-renew.timer` renews the certificates. The deploy hook `/etc/letsencrypt/renewal-hooks/deploy/50-ceph-certmgr` pushes a changed certificate into cephadm certmgr, then reconfigures and restarts mgmt-gateway or RGW. While the 21.2.0 workaround is active, it temporarily unpins the gateway first. `storage.yml` and `sso.yml` switch a service to `certificate_source: reference` once its certificate exists in certmgr.

### CephFS snapshots

`ceph_fs_snap_schedules` drives `snap_schedule`. The default takes a snapshot of `/` every hour and keeps 24 hourly, 7 daily and 4 weekly. Snapshots appear under `.snap/` in any directory. Ceph has no plain RBD snapshot scheduler; RBD snapshots come from CSI `VolumeSnapshot`s once Kubernetes consumes the cluster.

### S3 federation (STS)

RGW accepts `AssumeRoleWithWebIdentity` with Authentik tokens. The issuer `https://auth.goodmanners.services/application/o/ceph/` is registered as an OIDC provider through the IAM API, which `radosgw-admin` 21.2.0 cannot do. Thumbprints come from the IdP's live JWKS `x5c`. Two roles are trusted only for the token's `ceph_role` session tag:

| Role ARN | Requires tag `ceph_role` | S3 actions |
|---|---|---|
| `arn:aws:iam:::role/federated/ceph-s3-admin` | `administrator` | `s3:*` |
| `arn:aws:iam:::role/federated/ceph-s3-readonly` | `read-only` | `s3:Get*`, `s3:List*` |

The Authentik `ceph` scope mapping emits that tag as `https://aws.amazon.com/tags`. Example:

```bash
aws --endpoint-url https://s3.cloud.danmanners.com sts assume-role-with-web-identity \
  --role-arn arn:aws:iam:::role/federated/ceph-s3-admin --role-session-name me \
  --web-identity-token "$ID_TOKEN"
```

Re-run `storage.yml` after rotating Authentik's signing key, so the thumbprint is refreshed.

### Upgrading Ceph

Bump `ceph_version` and run `prepare.yml` to update the host packages. Then run `ceph orch upgrade start --image quay.io/ceph/ceph:v<version>` and watch it with `ceph orch upgrade status`.

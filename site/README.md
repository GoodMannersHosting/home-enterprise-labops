# HELO site

The marketing/docs site for **HELO — Home Enterprise LabOps**, built with
Vite + React + TypeScript and deployed to GitHub Pages at
[helo.goodmanners.services](https://helo.goodmanners.services/).

## Local development

```bash
cd site
npm install
npm run dev       # http://localhost:5173/
```

`npm run build` typechecks (`tsc --noEmit`) and emits the static site into
`site/dist/`. `npm run preview` serves the production build locally.

## Deployment

Pushes to `main` that touch `site/**` build and deploy via
[`.github/workflows/pages.yml`](../.github/workflows/pages.yml)
(`actions/deploy-pages`). No branch-based deploy is used — the workflow is the
source of truth.

### One-time GitHub repo setup

In **Settings → Pages**:

1. Source: **GitHub Actions** (not "Deploy from a branch").
2. Leave everything else at defaults. The custom domain is set automatically
   from `public/CNAME` — no other setting is required.

### DNS (one-time, hand-managed in Route53)

`helo.goodmanners.services` is a subdomain of the `goodmanners.services` zone,
which lives in Route53. Add one hand-managed record:

| Type  | Name                   | Value                              |
|-------|------------------------|------------------------------------|
| CNAME | `helo.goodmanners.services` | `goodmannershosting.github.io.` |

The zone is otherwise managed dynamically by dnsweaver (and the records are not
Terraform/Pulumi-managed), so this record should be added in the AWS console /
`aws route53` — **not** via the `goodmanners.services` club of dnsweaver-managed
hostnames. Once the record resolves, GitHub Pages issues the HTTPS certificate
automatically (can take a few minutes).

## Notes

- The base path is `/` (`base: "/"` in `vite.config.ts`) because the site is
  served from the custom domain root — not under a project path.
- `dist/` is generated; do not commit it (see `.gitignore`).
- The content in `src/data.ts` mirrors the stack status table in
  `.github/readme.md` — update both when the stack changes.

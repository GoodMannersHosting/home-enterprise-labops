# Demo pipelines

Two small demo pipelines for the Concourse CI instance, meant to exercise
the worker end-to-end. They live in this folder so they can be re-applied
with `fly` when the instance is rebuilt. **They are not wired into the
repo or deployed by ArgoCD.**

## `hello-world.yml`

The smallest possible pipeline: pulls an Alpine image, runs a task,
prints the output. Use this to check the deployment is wired correctly.

## `artifacts-demo.yml`

Two-task pipeline: `build` writes `summary.txt` and `build-id.txt`,
`verify` reads them back via artifacts and fails the build if the
expected content is missing. Use this to check that artifacts pass
correctly between tasks.

## Applying

Prerequisites: `fly` authenticated against the instance (`fly -t ci`)
and the main team with OIDC access (see `scripts/concourse-keygen.sh`).

```bash
fly -t ci set-pipeline -n -f ci/hello-world.yml
fly -t ci set-pipeline -n -f ci/artifacts-demo.yml
```

Then trigger them via the UI or with `fly -t ci trigger-job <pipeline>/<job>`.

## Notes

- The demo images pin `alpine:3.21`. Both tasks run on the Houdini
  runtime (tasks execute directly on the worker host — see the
  concourse Constraints section in
  `kubernetes/services/concourse/README.md`).
- No secrets, no external resources — intentionally self-contained.
- `fly validate-pipeline -c ci/hello-world.yml` (and the same for
  `artifacts-demo.yml`) validates both files against the server's
  pipeline schema.

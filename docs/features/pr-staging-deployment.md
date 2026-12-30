# PR staging deployment

`PR staging` (`.github/workflows/pr-staging.yml`) runs in GitHub Actions when a
same-repository PR targeting `main` opens or receives another commit. It also
supports **Actions → PR staging → Run workflow** with an existing PR number.
The workflow builds the PR's current head, runs `npm test`, and uploads only
`dist/client`. A separate job checks out trusted `main`, applies the staging
protections, publishes to `BeemaHealth/beemahealth-staging`, and verifies the
live site. It comments on the PR with the URL, SHA, test outcome, and run log.
Failed tests or builds leave the prior staging deployment in place.

The test command excludes one existing IndexNow test that reads the gitignored
`deploy-frontend-prod.sh` file. Every other frontend test runs, and the PR
comment calls out this exclusion. The production deployment script is not
copied into the cloud job.

## Security and isolation

- The PR build job gets read-only repository access, no staging secret, no
  persisted checkout credential, and no shared dependency cache. It can run
  untrusted build scripts without acquiring the staging key.
- The publishing job does not execute PR code. It treats the build artifact as
  data and rejects links and special files. The preparation script adds
  `noindex, nofollow` to every HTML page, removes the GTM script and noscript
  fallback, removes the sitemap and llms file, and writes `.nojekyll` and
  `CNAME`. Staging builds receive empty production analytics IDs.
- `STAGING_DEPLOY_KEY` is an Actions **environment secret** on the source repo's
  `staging` environment. Its public key is a **write-enabled deploy key only on
  `BeemaHealth/beemahealth-staging`**. The private key is unavailable to PR
  jobs and cannot write to the source repository. The environment's deployment
  branch policy allows only `main`, which is the trusted ref for this workflow.
- One workflow concurrency group serializes all staging deployments. Before
  publishing, the job confirms the PR is still open at the exact tested SHA.
  The staging repository receives a normal fast-forward push, so a concurrent
  external deployment makes the push fail rather than overwrite it.

## Review and recovery

The staging site has one current version, not one preview per PR. Read
`https://staging.beemahealth.com/staging-deployment.json` to confirm its
`pr_number`, full `source_sha`, and `workflow_run_id`. GitHub Pages propagation
can take several minutes; the workflow waits up to six minutes for the marker.
Review the changed pages visually only after the Action succeeds. If another
PR has replaced staging, manually run `PR staging` for the PR you want to
review. A new commit to a PR also runs the workflow automatically.

The local `deploy-frontend-staging.sh` remains available for manual staging
work. It uses the same artifact preparation and fast-forward publisher.
Manual local deployments record PR number `0` unless `STAGING_PR_NUMBER` is
set. Neither workflow nor script deploys to production.

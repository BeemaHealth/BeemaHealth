# Start Feature

Use this command to start a focused branch for a requested code change. Follow
`AGENTS.md` for the engineering and staging review gates.

1. Inspect `git status`, the current branch, and existing related local and
   remote branches. If a related branch already contains the requested work,
   continue it. Preserve unrelated uncommitted work. Use an isolated worktree
   when the current checkout is dirty; never stash or discard work without the
   user's permission.
2. Create a descriptive branch from the current `main` for new work. Refresh
   remote refs when available. Do not force-push or rewrite another agent's
   branch.
3. Read the relevant feature docs and code, then implement the smallest correct
   change. Use `/discover-feature` for nontrivial discovery when it will clarify
   scope or design.
4. Run `npm test`. For changed TypeScript files, run ESLint on those files and
   `npx tsc --noEmit`. Run backend tests only when backend code was requested
   and changed. Fix regressions before submitting the PR.
5. Commit and push only the requested change, then create a PR against `main`.
   Never merge or deploy to production automatically.
6. Wait for the `PR staging` Action to pass. Confirm the PR number and source
   SHA in `https://staging.beemahealth.com/staging-deployment.json`, then
   visually inspect the changed pages. If the shared site was replaced by
   another PR, rerun `PR staging` with this PR number.
7. Report the PR link, staging link, test results, and outstanding issues.
   Creating a PR alone does not finish the task.

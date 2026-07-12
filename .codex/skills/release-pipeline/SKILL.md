---
name: release-pipeline
description: Audit the current repo diff for secrets or unrelated changes, run the strongest relevant release verification, bump package/app versions, commit and push, create a matching Git tag, build release artifacts, publish a GitHub release, upload verified assets, and report final links. Use when the user asks to publish/release a new version, make a small/patch release, perform one-stop safe release work, or solidify a repeatable release process for a GitHub-hosted app.
---

# Release Pipeline

Use this skill from the repository root when the task is **safe release**, not merely "run tests". Own the whole chain: diff audit -> verification -> version bump -> commit/push -> tag -> build/package -> GitHub release -> asset verification.

## Workflow

1. Inspect the repo before touching release state:
   - `git status --short --branch`
   - `git diff --stat`
   - `git diff -- . ':(exclude)package-lock.json' ':(exclude)pnpm-lock.yaml' ':(exclude)yarn.lock'` when practical
   - `git remote -v`
   - `gh auth status` if GitHub release/push is required
   - read the app/package version (`package.json` first; also check other repo-owned version files)
2. Audit pending changes before any commit:
   - look for secrets, tokens, cookies, auth headers, local absolute paths, debug-only logs, scratch files, or unrelated edits
   - review added/deleted docs/spec/config files explicitly so temporary notes do not ship
   - include only intentional files in staging; stop and fix/exclude suspicious changes
3. Verify with repo-owned commands:
   - prefer documented scripts in `package.json`, `README`, `AGENTS.md`, or repo-local scripts over ad hoc commands
   - run the narrowest proving test for the change first when available
   - for a real release, run the strongest relevant verification the repo supports, commonly `npm test`, `npm run test:node`, `npm run test:ui`, `npm run dist:win`, `pnpm test:risk`, or `pnpm test:full`
   - if a command fails, do not publish unless it is clearly an unrelated/pre-existing harness issue and you can explain why the release is still safe
4. Bump version after the code is releasable:
   - inspect recent tags: `git tag --sort=-version:refname`
   - default "small version" to the next patch version (for example `0.22.6` -> `0.22.7`) unless the user clearly means a semver minor bump
   - update `package.json`, lockfiles, manifests, installer metadata, and any repo-owned version references that must stay in sync
   - rerun at least a lightweight verification after the version bump when lockfiles/manifests changed
5. Commit and publish source:
   - stage only the intended product + version files
   - use a concise release-oriented commit message, for example `Release v0.22.7`
   - `git commit`
   - `git push origin <current-branch>`
   - create and push an annotated tag: `git tag -a v<version> -m "v<version>"`; `git push origin v<version>`
6. Build and verify release assets:
   - use the repo's release script (`npm run dist:win`, `npm run build`, `pnpm electron:build:zip`, etc.)
   - capture the exact artifact path(s), size, and timestamp
   - smoke-check the artifact when the repo provides a script or when inexpensive
7. Publish GitHub release:
   - use `gh release create v<version> ...` when the release does not exist; otherwise use `gh release upload ... --clobber` only for intentional replacement
   - keep the release title equal to the tag unless the repo has a different convention
   - derive concise release notes from the audited diff; do not paste huge raw diffs
   - verify with `gh release view v<version> --json url,assets` and record final URLs
8. Final handoff:
   - report commit hash, branch, version, tag, local artifact path(s), GitHub release URL, and downloadable asset URL(s)
   - state any skipped/failed verification honestly

## Audit Rules

- Search or inspect for obvious leaks before shipping: `sk-`, `ghp_`, `Bearer `, `Authorization`, cookies, `.env`, private keys, machine paths like `C:\Users\...` or `D:\...`.
- Test-only placeholders are acceptable only when fake and scoped to tests.
- Treat deleted files as risky until confirmed intentional.
- Do not include generated release output in source commits unless the repo intentionally tracks it.

## Versioning Rules

- Default bump: patch.
- If the user says "minor version" explicitly, bump semver minor and reset patch.
- Tag format: `v<version>`.
- Keep `package-lock.json`/lockfiles synced by using `npm version --no-git-tag-version <version>` or the package manager's equivalent when appropriate.

## GitHub Release Rules

- Prefer `gh` CLI for release creation/upload and verification.
- Verify uploaded assets by reading the release asset list after upload; do not trust command success alone.
- If GitHub auth or network is unavailable, complete local release prep and report the exact blocker.

## Suggested Prompt Shapes

- `Use $release-pipeline to publish this repo as a new patch release.`
- `Use $release-pipeline to audit the current changes, bump the version, build the Windows artifact, and create a GitHub release.`
- `Use $release-pipeline for a safe one-stop release: verify, commit, push, tag, package, upload, and report links.`

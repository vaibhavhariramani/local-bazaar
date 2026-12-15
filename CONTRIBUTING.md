# Contributing to Local Bazaar

This repo is a thin shell around three independent Flutter apps, wired in as git submodules, plus shared documentation, scripts, the landing page, and the blog. Read [docs/development/GIT_SUBMODULES.md](docs/development/GIT_SUBMODULES.md) first — most contribution mistakes here are submodule mistakes, not code mistakes.

## Where your change goes

| Change type | Where |
|---|---|
| A fix or feature inside one app | Inside that app's submodule directory, on its own branch (see submodule doc), pushed to that app's own repo, then the pointer bumped in this repo |
| Shared documentation | `docs/` in this repo directly |
| Firestore rules/indexes/schema decisions that affect more than one app | `firestore.rules` and `firestore.indexes.json` in the [admin panel repo](https://github.com/vaibhavhariramani/multi-store-ecommerce-admin), which owns the shared backend, then implemented in whichever app(s) own that data |
| Landing page or blog content | `landing-page/` or `blog/` in this repo directly |
| Cross-cutting setup scripts | `scripts/` in this repo directly |

## Before you start

1. Read [docs/architecture/CURRENT_ARCHITECTURE.md](docs/architecture/CURRENT_ARCHITECTURE.md) — know what already exists before proposing to rebuild it.
2. Check `docs/architecture/*.md` for the relevant target-architecture doc if one exists. If a doc describes something not yet built, it's marked `Status: Planned` — treat that as a spec to implement, not a bug report.
3. For anything touching authentication, Firestore security rules, or cross-app data (orders, users, stores), check the admin panel's `firestore.rules` and its tests in `tests/rules/` — store isolation is a hard requirement, not a nice-to-have.

## Code style

- Keep GetX conventions consistent with the module you're editing (`bindings/controllers/views` per feature). Don't introduce a different state-management approach inside an existing app without discussing it first — see the target architecture docs for the rationale.
- Don't hardcode Firestore collection names as ad hoc string literals in new code — use or introduce a constants file for the module you're touching.
- No dead code, no commented-out blocks left "just in case" — delete it, git history has it if it's needed again.
- Match the existing null-safety and error-handling patterns in the file you're editing; don't silently swallow errors (`catch (e) {}`).

## Firestore schema changes

Any change to a collection's shape, a new collection, or a change to how `shopId`/`regionId` tenant scoping works must be reflected in [docs/architecture/MULTI_TENANCY.md](docs/architecture/MULTI_TENANCY.md) in the same change. Undocumented schema drift is exactly what created the two unreconciled category collections this project inherited — don't repeat that.

## Pull requests

- One logical change per PR, inside the relevant submodule's own repo.
- If your change also requires a submodule-pointer bump in this repo, say so in the PR description and open the pointer-bump PR here separately once the submodule PR is merged.
- Include what you tested (golden path + at least one edge case) — see `docs/development/DEBUGGING.md` for how to exercise each app locally against a real or emulated Firebase backend.

## Security

Do not commit API keys, service account files, or credentials of any kind, in this repo or any submodule. See [SECURITY.md](SECURITY.md) for the current remediation status of previously-committed secrets and where new configuration should live instead.

# Working with the Git Submodules

This master repository does not contain the three apps' source code. It contains a **pointer** (a specific commit hash) to each app's own repository. This is the single most important thing to understand before making changes — get it wrong and you'll either lose work or push nothing at all.

## What a submodule actually is

```text
local-bazaar/                          (this repo)
  .gitmodules                          <- records url + branch per submodule
  Multi-Store-Admin-Panel/  ───────┐
  Multi-Store-Client-App/   ───────┼── each is a full clone of its own repo,
  Multi-Store-Delivery-App/ ───────┘   checked out at one specific commit
```

`local-bazaar` doesn't track *files* inside `Multi-Store-Admin-Panel/` — it tracks one gitlink entry per submodule, which is just a commit SHA. When you `git add Multi-Store-Admin-Panel` in the master repo, you are recording "the admin panel submodule now points at commit `abc123`," not staging any of the admin panel's files.

**Submodules do not auto-sync.** Committing inside a submodule does not push it anywhere, and does not update the master repo's pointer. Pushing a submodule to its own GitHub repo does not touch the master repo at all. Every step below is manual by design — that's normal git submodule behavior, not a limitation of this setup.

## Cloning this repo for the first time

```bash
git clone --recurse-submodules https://github.com/vaibhavhariramani/local-bazaar.git
```

If you (or someone) already cloned without `--recurse-submodules`, the three app directories will exist but be **empty**:

```bash
git submodule update --init --recursive
```

## Making a change inside one app

Say you're improving the admin dashboard:

```bash
cd Multi-Store-Admin-Panel

git status                 # confirm you're on getx-architecture, not detached HEAD
git checkout getx-architecture   # if you land in detached HEAD, see below

# ... make your changes ...

git add .
git commit -m "Improve admin dashboard UX"
git push origin getx-architecture   # pushes to VDS-Admin-Panel-Ecommerce-App, NOT to local-bazaar

cd ..
git add Multi-Store-Admin-Panel     # stages the NEW commit hash as the submodule pointer
git commit -m "Update admin panel submodule to latest dashboard UX"
git push                            # pushes the pointer update to local-bazaar
```

Two pushes, two different repositories, two different commits. If you skip the second `git push` (from the master repo root), the admin panel repo has your change but `local-bazaar` still points at the old commit — anyone who clones `local-bazaar` and runs `git submodule update` will silently get the *old* code.

Branch-per-app note: each submodule is pinned to a specific branch in `.gitmodules` (Admin: `getx-architecture`, Delivery: `main`, Client: `getx_Architecture` — note the different casing/underscore, that's the actual branch name on that repo, not a typo). `git submodule update --remote` will only ever pull that configured branch.

## Detached HEAD

After `git submodule update --init`, each submodule checks out a specific *commit*, not a branch — so `git -C Multi-Store-Admin-Panel status` will normally say `HEAD detached at abc123`. This is expected and harmless for reading code. It becomes a problem the moment you commit: a commit made in detached HEAD isn't on any branch, so `git push origin getx-architecture` won't include it and it's easy to lose track of.

**Before editing any submodule's code, always run:**

```bash
git -C Multi-Store-Admin-Panel checkout getx-architecture
git -C Multi-Store-Admin-Panel pull origin getx-architecture
```

If you already committed in detached HEAD by mistake:

```bash
cd Multi-Store-Admin-Panel
git branch recover-my-work      # creates a branch pointing at your detached commits
git checkout getx-architecture
git merge recover-my-work       # or cherry-pick, if you only want some commits
```

## Pulling other people's changes

Two levels, and you need both:

```bash
git pull                              # updates local-bazaar's own files + submodule pointers
git submodule update --init --recursive   # actually checks out the commits those pointers now reference
```

If someone updated the admin panel and pushed both the submodule commit and the pointer update, `git submodule update` moves your local `Multi-Store-Admin-Panel/` to that new commit (detached HEAD again — see above).

To instead track the latest commit on each submodule's configured branch (skipping the master repo's pinned pointer, useful during active development):

```bash
git submodule update --remote --merge
```

Use this deliberately — it moves your submodules ahead of what the master repo's committed pointers say, and you'll want to commit the resulting pointer bump afterward if you want to keep it.

## Switching branches inside a submodule

Submodules aren't limited to the branch in `.gitmodules` — that's just what `submodule update` checks out by default. To work on a different branch temporarily:

```bash
cd Multi-Store-Admin-Panel
git checkout -b my-feature-branch
# ... work, commit, push to origin ...
```

Merging `my-feature-branch` into `getx-architecture` and updating `.gitmodules`/the pointer is a separate, deliberate step — nothing here happens automatically.

## CI/CD considerations

- Any CI job that clones `local-bazaar` needs `--recurse-submodules` (or an explicit `git submodule update --init --recursive` step) or the app directories will be empty and every build will fail confusingly.
- A CI job building one app's submodule directly from its own repo (e.g. the Admin panel's own GitHub Actions workflow) is unaffected by any of this — it never sees the master repo at all.
- If a CI pipeline runs against `local-bazaar` and needs the *latest* code from each app rather than the last pinned pointer, it must explicitly run `git submodule update --remote` — the default checkout only ever gets what was last committed to the pointer, which can lag behind each app's own `main`/architecture branch.
- Private submodule repos need the CI runner's git credentials to have read access to all three app repos, not just `local-bazaar` — a common CI failure mode is a checkout action authenticated only for the outer repo.

## Quick reference

| I want to... | Command |
|---|---|
| Clone everything | `git clone --recurse-submodules <url>` |
| Fill in submodules after a plain clone | `git submodule update --init --recursive` |
| Get everyone's latest submodule pointers | `git pull && git submodule update --init --recursive` |
| Fast-forward a submodule to its branch tip (not just the pinned commit) | `git submodule update --remote --merge` |
| Check which branch a submodule is on | `git -C <path> branch --show-current` (empty output = detached HEAD) |
| Record a submodule's new commit in the master repo | `git add <path> && git commit -m "..."` (from the master repo root) |

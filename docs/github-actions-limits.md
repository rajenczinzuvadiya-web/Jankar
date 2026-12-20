# ⚠️ GitHub Actions storage & minutes limit — read before touching workflows

This account (`rajenczinzuvadiya-web`) is on the **GitHub Free plan**. The limits are **shared across ALL repos** of the
account (krupa-digital-hub, krupa-doc-hub, Jankar, sahayak, digital-deled, shala-pothi, shala-pothi-releases, …):

- **0.5 GB Actions storage** for private repos: workflow artifacts + GitHub Packages, all repos combined
  (public repos such as Jankar are free).
- **Free Actions minutes** for private repos: Linux = 1x, Windows = 2x, macOS = 10x.

**December 2026:** the storage hit 100% and the Weekly backups of Digital Hub and Doc Hub failed on 2026-12-20
("Artifact storage quota has been hit"). Both backups were GitHub artifacts kept 35 days (Digital Hub ≈ 20 MB a copy,
Doc Hub < 1 MB; ≈ 62 MB together), so most of the 0.5 GB is used by other repos. Since 2026-12-20 both backups are
kept as files of a **private Release** of their own repo (newest 5), which does not count against Actions storage.

## Rules for any AI agent / developer working in this repo

1. **Ask the owner before adding `actions/upload-artifact`.** If an artifact is really needed, always set
   `retention-days` (max 10) and keep the files small.
2. **Never store backups, builds, zips, videos or other large files as GitHub artifacts.** Use other storage
   (private Release files, Google Drive, …) for backups.
3. **Ask the owner before publishing to GitHub Packages** (npm / Docker images). Packages count against the same 0.5 GB.
4. **Use `runs-on: ubuntu-latest`.** Avoid Windows / macOS runners unless there is no other way.
5. **Keep workflows light:** `concurrency` with `cancel-in-progress: true`, scheduled (cron) jobs no more often than
   needed, never the full CI twice for the same change.
6. **Before you create a new workflow, or change an artifact or retention setting, warn the owner in Gujarati** about
   how it will affect storage and minutes, and wait for a yes.
7. Repo setting **Settings → Actions → General → artifact retention**: 7 days or less. Don't increase it.

## If a workflow fails with a storage / artifact upload error

Tell the owner in Gujarati, click by click:
- Actions storage (0.5 GB) is probably full; code, PRs, merges, Vercel deploys and GitHub Pages still work.
- Who uses it: **Settings → Billing and licensing → Usage → Group by: Repository**.
- Old artifacts can be deleted: **Actions → old run → Artifacts → 🗑** (download a backup first).
- Usage resets on the 1st of every month.
- A **$0 budget for Actions** (Billing and licensing → Budgets and alerts) blocks extra usage instead of billing money.

# Copilot instructions

The repository rules live in [`AGENTS.md`](../AGENTS.md) and apply to every tool. In short:

- Never commit or push to `master`; open a pull request from a new branch.
- Only the site owner approves and merges. Do not add labels, approve, merge or enable auto-merge.
- Run `node .github/scripts/check-site.mjs` before opening a PR and report what actually ran.
- Never print, commit or paste tokens, `.env` files or secrets.
- The roadmap is add-only: add `roadmap/items/<slug>.json` and `roadmap/releases/<version>.json`, then run `node .github/scripts/build-roadmap.mjs --write` to regenerate `items.json` and `CHANGELOG.md`.
- Changes to `.github/`, `cloudflare/`, deployments or repository settings need the owner's explicit request.
- Site text is Persian, RTL; user data is rendered with `textContent`, never raw HTML.

Read [`CONTRIBUTING.md`](../CONTRIBUTING.md) for the full workflow and [`docs/GOVERNANCE.md`](../docs/GOVERNANCE.md) for decision rules.

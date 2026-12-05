# Copilot instructions

The repository rules live in [`AGENTS.md`](../AGENTS.md) and apply to every tool. In short:

- Never commit or push to `master`; open a pull request from a new branch.
- Only the site owner approves and merges. Do not add labels, approve, merge or enable auto-merge.
- Run `node .github/scripts/check-site.mjs` before opening a PR and report what actually ran.
- Never print, commit or paste tokens, `.env` files or secrets.
- A change to `roadmap/items.json` needs a version bump, a `releases` entry and a matching section in `roadmap/CHANGELOG.md`.
- Changes to `.github/`, `cloudflare/`, deployments or repository settings need the owner's explicit request.
- Site text is Persian, RTL; user data is rendered with `textContent`, never raw HTML.

Read [`CONTRIBUTING.md`](../CONTRIBUTING.md) for the full workflow and [`docs/GOVERNANCE.md`](../docs/GOVERNANCE.md) for decision rules.

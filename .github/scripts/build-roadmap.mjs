#!/usr/bin/env node
/**
 * TaKey — build the roadmap data from append-only fragments.
 *
 * Every roadmap item lives in its own file (`roadmap/items/<slug>.json`) and
 * every release lives in its own file (`roadmap/releases/<version>.json`).
 * Both folders are additive: a pull request adds new files or edits one item
 * file, so two open pull requests never touch the same lines and cannot
 * conflict with each other.
 *
 * `roadmap/items.json` (what the site loads) and `roadmap/CHANGELOG.md` are
 * generated from those fragments. They are still committed, because the static
 * site serves them, but nobody edits them by hand and they are rebuilt
 * automatically whenever master is merged into a pull request (see
 * .github/scripts/resolve-conflicts.mjs and .github/workflows/keep-prs-mergeable.yml).
 *
 * Usage:
 *   node .github/scripts/build-roadmap.mjs           # validate the fragments only
 *   node .github/scripts/build-roadmap.mjs --write   # rewrite items.json + CHANGELOG.md
 *   node .github/scripts/build-roadmap.mjs --check   # fail if the generated files are stale
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = process.cwd();
const ITEMS_DIR = join(ROOT, "roadmap", "items");
const RELEASES_DIR = join(ROOT, "roadmap", "releases");
const ITEMS_FILE = join(ROOT, "roadmap", "items.json");
const CHANGELOG_FILE = join(ROOT, "roadmap", "CHANGELOG.md");

// These mirror cloudflare/src/index.js and .github/scripts/check-site.mjs.
const SEMVER = /^\d+\.\d+\.\d+$/;
const SLUG = /^[a-z0-9][a-z0-9-]{1,41}$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const KINDS = new Set(["done", "next"]);
const TITLE_MAX = 120;
const DETAILS_MAX = 1200;

const SUMMARY = "هر تغییر با Pull Request انجام می‌شود؛ تأیید مالک یعنی مرج همان PR.";
const ITEM_KEYS = new Set(["slug", "title", "details", "kind", "since", "order"]);
const RELEASE_KEYS = new Set(["version", "date", "summary", "notes"]);

const errors = [];
const fail = (where, message) => errors.push(where + ": " + message);

function readFragments(dir, label) {
  if (!existsSync(dir)) {
    fail(label, "folder is missing");
    return [];
  }
  const out = [];
  for (const name of readdirSync(dir).sort()) {
    if (!name.endsWith(".json")) {
      fail(label + "/" + name, "only .json fragment files belong here");
      continue;
    }
    const path = join(dir, name);
    try {
      out.push({ file: name, at: label + "/" + name, data: JSON.parse(readFileSync(path, "utf8")) });
    } catch (error) {
      fail(label + "/" + name, "invalid JSON: " + error.message);
    }
  }
  return out;
}

function semverParts(version) {
  return String(version).split(".").map((part) => Number(part));
}

function compareSemver(left, right) {
  const a = semverParts(left);
  const b = semverParts(right);
  for (let index = 0; index < 3; index += 1) {
    if (a[index] !== b[index]) return a[index] - b[index];
  }
  return 0;
}

function text(value, max, at, field) {
  const value2 = String(value === undefined || value === null ? "" : value).trim();
  if (!value2) {
    fail(at, field + " is required");
    return "";
  }
  if (max && value2.length > max) fail(at, field + " must be at most " + max + " characters");
  return value2;
}

/* -------------------------------------------------------------- releases */

const releases = [];
const releaseVersions = new Set();
for (const fragment of readFragments(RELEASES_DIR, "roadmap/releases")) {
  const at = fragment.at;
  const data = fragment.data;
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    fail(at, "must contain one release object");
    continue;
  }
  for (const key of Object.keys(data)) {
    if (!RELEASE_KEYS.has(key)) fail(at, "unknown field " + JSON.stringify(key));
  }
  const version = text(data.version, 0, at, "version");
  if (version && !SEMVER.test(version)) fail(at, "version must look like 1.6.0");
  else if (version && fragment.file !== version + ".json") {
    fail(at, "file name must be " + version + ".json (one release per file)");
  }
  if (version) {
    if (releaseVersions.has(version)) {
      fail(at, "duplicate release version " + version + " — two pull requests picked the same version; bump one of them");
    }
    releaseVersions.add(version);
  }
  const date = text(data.date, 0, at, "date");
  if (date && !DATE.test(date)) fail(at, "date must be YYYY-MM-DD");
  const summary = text(data.summary, 0, at, "summary");
  const notes = data.notes === undefined ? "" : String(data.notes).trim();
  releases.push({ version, date, summary, notes, at });
}
releases.sort((left, right) => compareSemver(left.version, right.version));

/* ----------------------------------------------------------------- items */

const items = [];
const itemSlugs = new Set();
for (const fragment of readFragments(ITEMS_DIR, "roadmap/items")) {
  const at = fragment.at;
  const data = fragment.data;
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    fail(at, "must contain one roadmap item object");
    continue;
  }
  for (const key of Object.keys(data)) {
    if (!ITEM_KEYS.has(key)) fail(at, "unknown field " + JSON.stringify(key));
  }
  const slug = String(data.slug || "").trim();
  if (!SLUG.test(slug)) fail(at, "slug must be lowercase latin, digits and dashes (2-42 chars)");
  else if (fragment.file !== slug + ".json") fail(at, "file name must be " + slug + ".json");
  else if (itemSlugs.has(slug)) fail(at, "duplicate slug " + slug);
  else itemSlugs.add(slug);
  const title = text(data.title, TITLE_MAX, at, "title");
  if (title && title.length < 3) fail(at, "title must be at least 3 characters");
  const details = text(data.details, DETAILS_MAX, at, "details");
  if (details && details.length < 3) fail(at, "details must be at least 3 characters");
  if (!KINDS.has(data.kind)) fail(at, "kind must be done or next");
  const since = String(data.since || "").trim();
  if (!releaseVersions.has(since)) {
    fail(at, "since must name a release version (roadmap/releases/" + (since || "…") + ".json)");
  }
  let order = Number.MAX_SAFE_INTEGER;
  if (data.order !== undefined) {
    if (!Number.isInteger(data.order) || data.order < 0) fail(at, "order must be a non-negative integer");
    else order = data.order;
  }
  items.push({ at, order, slug, title, details, kind: data.kind, since });
}
items.sort((left, right) => left.order - right.order || left.slug.localeCompare(right.slug));

if (!releases.length) fail("roadmap/releases", "at least one release fragment is required");
if (!items.length) fail("roadmap/items", "at least one item fragment is required");

/* ----------------------------------------------------------------- build */

const version = releases.length ? releases[releases.length - 1].version : "";
const updated = releases.map((release) => release.date).sort().at(-1) || "";

const itemsJson =
  JSON.stringify(
    {
      schema: 1,
      version,
      updated,
      summary: SUMMARY,
      releases: releases.map(({ version: releaseVersion, date, summary }) => ({
        version: releaseVersion,
        date,
        summary,
      })),
      items: items.map(({ slug, title: title2, details, kind, since }) => ({
        slug,
        title: title2,
        details,
        kind,
        since,
      })),
    },
    null,
    2
  ) + "\n";

const CHANGELOG_HEADER = [
  "# تاریخچهٔ نسخه‌های رودمپ",
  "",
  "این فایل با `node .github/scripts/build-roadmap.mjs --write` از قطعه‌های `roadmap/releases/<version>.json` ساخته می‌شود و دستی ویرایش نمی‌شود. فهرست آیتم‌ها هم از `roadmap/items/<slug>.json` در [`items.json`](items.json) جمع می‌شود؛ صفحهٔ [رودمپ](https://taakeey.github.io/roadmap/) نسخهٔ فعلی و خلاصهٔ هر نسخه را نشان می‌دهد.",
  "",
  "قاعده برای یک تغییر تازه: یک فایل تازه در `roadmap/releases/` با نسخهٔ بعدی و یک یا چند فایل در `roadmap/items/` بساز، بعد `--write` را اجرا کن. دو Pull Request باز هم‌زمان به هم دست نمی‌زنند، چون هر کدام فایل‌های خودش را اضافه می‌کند.",
  "",
].join("\n");

const CHANGELOG_SECTIONS = releases
  .slice()
  .reverse()
  .map((release) => {
    const body = release.notes || "- " + release.summary;
    return "## " + release.version + " — " + release.date + "\n\n" + body.trim() + "\n";
  })
  .join("\n");

const changelog = CHANGELOG_HEADER + "\n" + CHANGELOG_SECTIONS;

/* ---------------------------------------------------------------- report */

if (errors.length) {
  console.error("Roadmap fragments have " + errors.length + " problem(s):");
  for (const error of errors) console.error(" - " + error);
  process.exit(1);
}

const mode = process.argv.includes("--write")
  ? "write"
  : process.argv.includes("--check")
    ? "check"
    : "validate";

const outputs = [
  { file: ITEMS_FILE, path: "roadmap/items.json", content: itemsJson },
  { file: CHANGELOG_FILE, path: "roadmap/CHANGELOG.md", content: changelog },
];

if (mode === "write") {
  for (const output of outputs) {
    const before = existsSync(output.file) ? readFileSync(output.file, "utf8") : "";
    if (before !== output.content) {
      writeFileSync(output.file, output.content);
      console.log("wrote " + output.path);
    }
  }
}

if (mode === "check") {
  let stale = 0;
  for (const output of outputs) {
    const current = existsSync(output.file) ? readFileSync(output.file, "utf8") : "";
    if (current !== output.content) {
      stale += 1;
      console.error(
        output.path + " is not generated from the fragments (run node .github/scripts/build-roadmap.mjs --write)"
      );
    }
  }
  if (stale) process.exit(1);
}

console.log(
  "Roadmap: " + items.length + " item fragments, " + releases.length +
    " release fragments, current version " + version + "."
);

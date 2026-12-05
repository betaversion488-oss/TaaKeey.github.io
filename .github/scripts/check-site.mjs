#!/usr/bin/env node
/**
 * TaKey — dependency-free checks for the static site and its contribution data.
 *
 * Runs on every pull request and on every push to master (see
 * .github/workflows/ci.yml). Contributors and agents run it locally with:
 *
 *   node .github/scripts/check-site.mjs
 *
 * It never touches the network and never writes files: it only reads the
 * checkout, so it is safe to run on an untrusted contribution.
 */
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, posix, relative } from "node:path";

const ROOT = process.cwd();
const SKIP_DIRS = new Set([".git", "node_modules", ".freebuff", ".wrangler", "dist"]);
const TEXT_EXTENSIONS = new Set([
  ".html", ".js", ".mjs", ".css", ".json", ".jsonc", ".md", ".txt",
  ".xml", ".yml", ".yaml", ".webmanifest",
]);
const SITE_ORIGIN = "https://taakeey.github.io";
const errors = [];

function fail(where, message) {
  errors.push(where + ": " + message);
}

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    const stat = statSync(full);
    if (stat.isDirectory()) {
      if (!SKIP_DIRS.has(name)) walk(full, out);
    } else {
      out.push(full);
    }
  }
  return out;
}

const files = walk(ROOT);
const pathOf = (file) => relative(ROOT, file).split("\\").join("/");
const relFiles = files.map(pathOf);
const textFiles = files.filter((file) => TEXT_EXTENSIONS.has(pathOf(file).slice(pathOf(file).lastIndexOf("."))));

/* ------------------------------------------------------------ JSON files */

const json = new Map();
for (const file of files.filter((f) => pathOf(f).endsWith(".json"))) {
  try {
    json.set(pathOf(file), JSON.parse(readFileSync(file, "utf8")));
  } catch (error) {
    fail(pathOf(file), "invalid JSON: " + error.message);
  }
}

/* ------------------------------------------------------------ roadmap */

// The limits below mirror cloudflare/src/index.js; a mismatch would make the
// site accept an item that the Worker later rejects (or the other way round).
const SEMVER = /^\d+\.\d+\.\d+$/;
const SLUG = /^[a-z0-9][a-z0-9-]{1,41}$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const KINDS = new Set(["done", "next"]);
const TITLE_MAX = 120;
const DETAILS_MAX = 1200;

const roadmap = json.get("roadmap/items.json");
if (!roadmap) {
  fail("roadmap/items.json", "file is missing or is not valid JSON");
} else {
  if (roadmap.schema !== 1) fail("roadmap/items.json", "schema must be 1");
  if (!SEMVER.test(String(roadmap.version || ""))) {
    fail("roadmap/items.json", "version must look like 1.2.0");
  }
  if (!DATE.test(String(roadmap.updated || ""))) {
    fail("roadmap/items.json", "updated must be a YYYY-MM-DD date");
  }
  const releases = Array.isArray(roadmap.releases) ? roadmap.releases : [];
  if (!releases.length) fail("roadmap/items.json", "releases must list at least one version");
  const versions = new Set();
  for (const [index, release] of releases.entries()) {
    const at = "roadmap/items.json releases[" + index + "]";
    if (!release || typeof release !== "object") {
      fail(at, "must be an object");
      continue;
    }
    if (!SEMVER.test(String(release.version || ""))) fail(at, "version must look like 1.2.0");
    else if (versions.has(release.version)) fail(at, "duplicate release version " + release.version);
    else versions.add(release.version);
    if (!DATE.test(String(release.date || ""))) fail(at, "date must be YYYY-MM-DD");
    if (!String(release.summary || "").trim()) fail(at, "summary is required");
  }
  const latest = releases.length ? releases[releases.length - 1].version : "";
  if (latest && latest !== roadmap.version) {
    fail("roadmap/items.json", "version " + roadmap.version + " must match the newest release " + latest);
  }
  const items = Array.isArray(roadmap.items) ? roadmap.items : [];
  if (!items.length) fail("roadmap/items.json", "items must not be empty");
  const seen = new Set();
  for (const [index, item] of items.entries()) {
    const at = "roadmap/items.json items[" + index + "]";
    if (!item || typeof item !== "object") {
      fail(at, "must be an object");
      continue;
    }
    if (!SLUG.test(String(item.slug || ""))) fail(at, "slug must be lowercase latin, digits and dashes (2-42 chars)");
    else if (seen.has(item.slug)) fail(at, "duplicate slug " + item.slug);
    else seen.add(item.slug);
    if (!KINDS.has(item.kind)) fail(at, "kind must be done or next");
    const title = String(item.title || "").trim();
    if (title.length < 3 || title.length > TITLE_MAX) fail(at, "title must be 3-" + TITLE_MAX + " characters");
    const details = String(item.details || "").trim();
    if (details.length < 3 || details.length > DETAILS_MAX) fail(at, "details must be 3-" + DETAILS_MAX + " characters");
    if (!versions.has(String(item.since || ""))) fail(at, "since must name a release version");
  }

  // The changelog is what a reader compares the current version against.
  const changelogPath = join(ROOT, "roadmap", "CHANGELOG.md");
  if (!existsSync(changelogPath)) {
    fail("roadmap/CHANGELOG.md", "missing");
  } else {
    const changelog = readFileSync(changelogPath, "utf8");
    if (!changelog.includes("## " + roadmap.version)) {
      fail("roadmap/CHANGELOG.md", "must document the current version (## " + roadmap.version + ")");
    }
  }
}

/* ---------------------------------------------- generated roadmap files */

// roadmap/items.json and roadmap/CHANGELOG.md are built from the add-only
// fragments in roadmap/items/ and roadmap/releases/ (see
// .github/scripts/build-roadmap.mjs). This fails when they are stale, so a pull
// request can never land a half-regenerated roadmap.
const builder = spawnSync(
  process.execPath,
  [join(ROOT, ".github/scripts/build-roadmap.mjs"), "--check"],
  { cwd: ROOT, encoding: "utf8" }
);
if (builder.status !== 0) {
  const output = ((builder.stdout || "") + (builder.stderr || ""))
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
  if (output.length) for (const line of output) fail("roadmap", line);
  else fail("roadmap", "the fragments do not build");
}

/* ------------------------------------------------------------ HTML */

const htmlFiles = files.filter((file) => pathOf(file).endsWith(".html"));

function decode(value) {
  return value
    .replace(/&amp;/g, "&")
    .replace(/&#38;/g, "&")
    .replace(/&quot;/g, '"');
}

function localTarget(fromPath, rawTarget) {
  const target = decode(rawTarget).trim();
  if (!target) return null;
  if (/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(target)) return null; // http(s), mailto, data…
  if (target.startsWith("#")) return null;
  const withoutQuery = target.split("#")[0].split("?")[0];
  if (!withoutQuery) return null;
  const fromDir = posix.dirname("/" + fromPath).replace(/^\/+/, "");
  let resolved = withoutQuery.startsWith("/")
    ? withoutQuery.slice(1)
    : posix.normalize(posix.join(fromDir, withoutQuery));
  if (resolved === "." || resolved === "") return "index.html";
  if (withoutQuery.endsWith("/") || resolved.endsWith("/")) return resolved + "index.html";
  const full = join(ROOT, resolved);
  if (existsSync(full) && statSync(full).isDirectory()) return resolved + "/index.html";
  return resolved;
}

for (const file of htmlFiles) {
  const at = pathOf(file);
  const html = readFileSync(file, "utf8");
  if (!/<title>[^<]+<\/title>/i.test(html)) fail(at, "missing a non-empty <title>");
  if (!/<html[^>]+lang=/i.test(html)) fail(at, "the <html> tag needs lang");
  if (!/<html[^>]+dir=/i.test(html)) fail(at, "the <html> tag needs dir");
  if (!/<meta[^>]+name=["']viewport["']/i.test(html)) fail(at, "missing the viewport meta tag");

  for (const match of html.matchAll(/(?:href|src)="([^"]*)"/gi)) {
    const target = localTarget(at, match[1]);
    if (!target) continue;
    if (!existsSync(join(ROOT, target))) {
      fail(at, 'points at a missing local file: "' + match[1] + '"');
    }
  }
}

/* ------------------------------------------------------------ sitemap and robots */

const sitemapFile = join(ROOT, "sitemap.xml");
if (!existsSync(sitemapFile)) {
  fail("sitemap.xml", "missing");
} else {
  const sitemap = readFileSync(sitemapFile, "utf8");
  const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1].trim());
  if (!locs.length) fail("sitemap.xml", "has no <loc> entries");
  const listed = new Set();
  for (const loc of locs) {
    const path = loc.startsWith(SITE_ORIGIN)
      ? loc.slice(SITE_ORIGIN.length)
      : "";
    if (!loc.startsWith(SITE_ORIGIN)) {
      fail("sitemap.xml", "url is outside the site origin: " + loc);
      continue;
    }
    const target = path === "" || path === "/" ? "index.html" : path.replace(/^\//, "").replace(/\/?$/, "/") + "index.html";
    listed.add(target.replace(/\/+/g, "/"));
    if (!existsSync(join(ROOT, target))) fail("sitemap.xml", "url has no page: " + loc);
  }
  for (const file of htmlFiles) {
    const at = pathOf(file);
    const html = readFileSync(file, "utf8");
    const noindex = /<meta[^>]+name=["']robots["'][^>]*content=["'][^"']*noindex/i.test(html);
    if (!noindex && !listed.has(at)) {
      fail(at, "is indexable but missing from sitemap.xml");
    }
  }
}

if (!existsSync(join(ROOT, "robots.txt"))) fail("robots.txt", "missing");
else {
  const robots = readFileSync(join(ROOT, "robots.txt"), "utf8");
  if (!/Sitemap:\s*https:\/\/taakeey\.github\.io\/sitemap\.xml/.test(robots)) {
    fail("robots.txt", "must point at the absolute sitemap url");
  }
}

/* ------------------------------------------------------------ secrets */

const SECRET_PATTERNS = [
  [/gh[pousr]_[A-Za-z0-9]{20,}/, "a GitHub token"],
  [/github_pat_[A-Za-z0-9_]{20,}/, "a fine-grained GitHub token"],
  [/sk-[A-Za-z0-9]{20,}/, "an API secret key"],
  [/AKIA[0-9A-Z]{16}/, "an AWS access key"],
  [/-----BEGIN [A-Z ]*PRIVATE KEY-----/, "a private key"],
  [/client_secret\s*[:=]\s*["'][^"']{12,}["']/i, "a client secret value"],
];

for (const file of textFiles) {
  const at = pathOf(file);
  if (at === ".github/scripts/check-site.mjs") continue;
  const text = readFileSync(file, "utf8");
  for (const [pattern, label] of SECRET_PATTERNS) {
    if (pattern.test(text)) fail(at, "looks like it contains " + label);
  }
}

for (const file of relFiles) {
  const name = posix.basename(file);
  if (name === ".env" || name.startsWith(".env.") && name !== ".env.example") {
    fail(file, "environment files must never be committed");
  }
}

/* ------------------------------------------------------------ report */

const itemCount = roadmap && Array.isArray(roadmap.items) ? roadmap.items.length : 0;
console.log(
  "Checked " + htmlFiles.length + " pages, " + json.size + " JSON files and " +
  itemCount + " roadmap items."
);

if (errors.length) {
  console.error("\n" + errors.length + " problem(s):");
  for (const error of errors) console.error(" - " + error);
  process.exit(1);
}
console.log("All checks passed.");

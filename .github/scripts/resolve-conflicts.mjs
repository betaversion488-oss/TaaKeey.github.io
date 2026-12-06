#!/usr/bin/env node
/**
 * TaKey — resolve the conflicts a merge of master into a pull request can have.
 *
 * Every roadmap change lives in its own fragment file, so two pull requests do
 * not conflict on the roadmap itself. What can still conflict is the generated
 * output (`roadmap/items.json`, `roadmap/CHANGELOG.md`) and the two appending
 * files `sitemap.xml` and `contribute/published.json`. All four are rebuilt
 * from the branches that merged cleanly, so the conflict is mechanical:
 *
 *   - roadmap/items.json + roadmap/CHANGELOG.md  → regenerated from the fragments
 *   - sitemap.xml                               → union of both sides' <url> entries
 *   - contribute/published.json                 → union of both sides' published pages
 *
 * Anything else is a real content conflict: this script leaves it in place,
 * exits non-zero, and the workflow aborts the merge and asks a human.
 *
 * Run it inside a repository with an in-progress merge:
 *   node .github/scripts/resolve-conflicts.mjs
 */
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const GENERATED = new Set(["roadmap/items.json", "roadmap/CHANGELOG.md"]);

function git(args, options = {}) {
  return execFileSync("git", args, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], ...options });
}

function side(spec) {
  try {
    return git(["show", spec]);
  } catch {
    return null;
  }
}

const conflicted = git(["diff", "--name-only", "--diff-filter=U"])
  .split("\n")
  .map((line) => line.trim())
  .filter(Boolean);

if (!conflicted.length) {
  console.log("No conflicted files.");
  process.exit(0);
}

const unresolved = [];
const handled = [];

/* ------------------------------------------------------------- sitemap.xml */

function sitemapEntries(xml) {
  if (!xml) return [];
  // Keep the leading indentation so the rebuilt file looks like the original.
  return [...xml.matchAll(/[ \t]*<url>[\s\S]*?<\/url>/g)].map((match) => match[0].replace(/\s+$/, ""));
}

function locOf(entry) {
  const match = entry.match(/<loc>([^<]+)<\/loc>/);
  return match ? match[1].trim() : "";
}

function unionSitemap() {
  const ours = sitemapEntries(side(":2:sitemap.xml"));
  const theirs = sitemapEntries(side(":3:sitemap.xml"));
  const merged = new Map();
  for (const entry of [...ours, ...theirs]) {
    const loc = locOf(entry) || entry;
    if (!merged.has(loc)) merged.set(loc, entry);
  }
  const entries = [...merged.values()].sort((left, right) => {
    const a = locOf(left);
    const b = locOf(right);
    // The site root first, then alphabetically, like the original file.
    const rootA = a.replace(/^https?:\/\/[^/]+\/?/, "").length === 0;
    const rootB = b.replace(/^https?:\/\/[^/]+\/?/, "").length === 0;
    if (rootA !== rootB) return rootA ? -1 : 1;
    return a.localeCompare(b);
  });
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...entries,
    "</urlset>",
    "",
  ].join("\n");
}

/* ------------------------------------------------------ published.json */

function unionPublished() {
  const parse = (text) => {
    if (!text) return { updated: "", items: [] };
    try {
      const data = JSON.parse(text);
      return { updated: String(data.updated || ""), items: Array.isArray(data.items) ? data.items : [] };
    } catch {
      return null;
    }
  };
  const ours = parse(side(":2:contribute/published.json"));
  const theirs = parse(side(":3:contribute/published.json"));
  if (!ours || !theirs) return null;
  const seen = new Set();
  const items = [];
  for (const item of [...ours.items, ...theirs.items]) {
    const key = JSON.stringify(item);
    if (seen.has(key)) continue;
    seen.add(key);
    items.push(item);
  }
  const dates = [ours.updated, theirs.updated].filter(Boolean).sort();
  return JSON.stringify({ updated: dates.at(-1) || "", items }, null, 2) + "\n";
}

/* ------------------------------------------------------------- dispatch */

for (const path of conflicted) {
  if (GENERATED.has(path)) {
    handled.push(path + " (regenerated from the fragments)");
    continue;
  }
  if (path === "sitemap.xml") {
    const content = unionSitemap();
    if (sitemapEntries(content).length) {
      writeFileSync(path, content);
      handled.push(path + " (union of both sides)");
      continue;
    }
  }
  if (path === "contribute/published.json") {
    const content = unionPublished();
    if (content) {
      writeFileSync(path, content);
      handled.push(path + " (union of both sides)");
      continue;
    }
  }
  unresolved.push(path);
}

if (unresolved.length) {
  console.error("Cannot resolve these conflicts automatically:");
  for (const path of unresolved) console.error(" - " + path);
  console.error(
    "Two pull requests changed the same file in different ways; rebase the branch or rename the fragment " +
      "(a roadmap release version that another pull request already took also lands here)."
  );
  process.exit(1);
}

// The generated roadmap files are rebuilt from the fragments both sides brought.
// The builder is taken next to this file, so a copy run from master never runs
// the pull request's version of it. A conflict that did not touch the roadmap
// does not need it, so a broken fragment never blocks an unrelated merge.
if (conflicted.some((path) => GENERATED.has(path))) {
  const BUILD_SCRIPT = join(dirname(fileURLToPath(import.meta.url)), "build-roadmap.mjs");
  try {
    execFileSync(process.execPath, [BUILD_SCRIPT, "--write"], { stdio: "inherit" });
  } catch {
    console.error(
      "The fragments themselves do not build, so the generated files cannot be rebuilt; " +
        "this is a real content problem, not a merge artifact. Fix the fragment errors above."
    );
    process.exit(1);
  }
  git(["add", "--", "roadmap/items.json", "roadmap/CHANGELOG.md"]);
} else {
  console.log("The roadmap files were not conflicted; nothing to rebuild.");
}

for (const path of conflicted) {
  if (!GENERATED.has(path)) git(["add", "--", path]);
}

console.log("Resolved " + conflicted.length + " conflicted file(s):");
for (const line of handled) console.log(" - " + line);

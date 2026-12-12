#!/usr/bin/env node
// Check that every relative link and image in this repository resolves.
//
//   node scripts/check-links.mjs
//
// Rules:
//   • `http(s)://`, `mailto:` and pure `#anchor` targets are not checked;
//   • a link to another repository must use a full GitHub URL, not `../` —
//     a relative path that escapes the repository is reported as an error.
import { readFileSync, readdirSync, statSync, existsSync } from "fs";
import path from "path";
import { fileURLToPath } from "url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SKIP_DIRS = new Set(["node_modules", ".git", ".github", "coverage"]);
const errors = [];
let checked = 0;

function walk(dir, out = []) {
  for (const entry of readdirSync(dir)) {
    const full = path.join(dir, entry);
    if (statSync(full).isDirectory()) {
      if (!SKIP_DIRS.has(entry)) walk(full, out);
    } else if (entry.endsWith(".md")) {
      out.push(full);
    }
  }
  return out;
}

const linkRe = /(!?)\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g;

for (const file of walk(ROOT)) {
  const text = readFileSync(file, "utf8");
  const rel = path.relative(ROOT, file);
  for (const m of text.matchAll(linkRe)) {
    const raw = m[2];
    if (/^(https?:|mailto:|tel:|#)/.test(raw)) continue;
    const target = decodeURIComponent(raw.split("#")[0]);
    if (!target) continue;
    checked++;
    const resolved = path.resolve(path.dirname(file), target);
    const inside = !path.relative(ROOT, resolved).startsWith("..");
    if (!inside) {
      errors.push(`${rel}: "${raw}" escapes the repository — use a full GitHub URL`);
    } else if (!existsSync(resolved)) {
      errors.push(`${rel}: "${raw}" does not exist`);
    }
  }
}

for (const e of errors) console.error(`✗ ${e}`);
console.log(
  `${checked} relative link(s) checked in ${walk(ROOT).length} file(s); ${errors.length} problem(s).`,
);
if (errors.length) process.exitCode = 1;

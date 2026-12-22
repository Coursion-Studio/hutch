import { readFileSync, readdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const pages = readdirSync(root).filter((f) => f.endsWith(".html"));
const ids = new Map(pages.map((p) => [p, new Set([...readFileSync(join(root, p), "utf8").matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]))]));
const fails = [];

for (const page of pages) {
  const html = readFileSync(join(root, page), "utf8");
  for (const [, href] of html.matchAll(/href="([^"]*#[^"]+)"/g)) {
    if (/^(https?:|mailto:)/.test(href)) continue;
    const [file, hash] = href.split("#");
    const target = file || page;
    if (!ids.has(target) || hash === "top") continue;
    if (!ids.get(target).has(hash)) fails.push(`${page}: ${href} has no #${hash} on ${target}`);
  }
}

const site = readFileSync(join(root, "site.js"), "utf8");
for (const [, hash] of site.matchAll(/go: "#([^"]+)"/g)) if (!ids.get("index.html").has(hash)) fails.push(`site.js: palette entry #${hash} is missing on index.html`);

const index = readFileSync(join(root, "index.html"), "utf8");
const need = [
  [/<section id="try"[^>]*class="[^"]*\bpk\b/, "the merged Pounce section is #try"],
  [/id="hotkey"/, "old #hotkey links still land on the section"],
  [/class="skip" href="#try"/, "the skip link points at #try"],
  [/class="[^"]*js-pk[ "]/, "the Pounce stage is wired"],
  [/<button[^>]*js-pk-go/, "the Try it button is there"]
];
for (const [re, what] of need) if (!re.test(index)) fails.push(`index.html: ${what}`);
if ((index.match(/<section id="try"/g) || []).length !== 1) fails.push("index.html: exactly one #try section");
if (/sec-hotkey|js-kb[" ]|js-try[" ]/.test(index)) fails.push("index.html: the old hotkey or Try it markup is still there");

for (const f of readdirSync(root).filter((f) => f.endsWith(".js"))) {
  try { execFileSync(process.execPath, ["--check", join(root, f)], { stdio: "pipe" }); }
  catch (e) { fails.push(`${f}: ${String(e.stderr).split("\n").slice(0, 4).join(" ")}`); }
}

if (fails.length) { console.error(fails.join("\n")); process.exit(1); }
console.log(`ok: ${pages.length} pages, in-page links resolve, merged #try section in place`);

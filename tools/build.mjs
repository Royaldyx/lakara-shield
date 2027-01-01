// npm run build          rakit ulang ekstensi ke folder extension/
// npm run update-filter  ambil filter terbaru, lalu rakit ulang
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { copyWar } from "@adguard/tswebextension/cli";
import { LISTS } from "../src/lists.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(import.meta.url);
const pkg = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
const out = path.join(root, "extension"), tmp = path.join(root, "build-tmp");

const findPkg = name => { let d = root; for (;;) { const p = path.join(d, "node_modules", name); if (fs.existsSync(p)) return p; const up = path.dirname(d); if (up === d) throw new Error("Belum npm install: " + name); d = up; } };
const dnr = findPkg("@adguard/dnr-rulesets");
const filters = path.join(dnr, "dist/filters/chromium-mv3");
const dv = JSON.parse(fs.readFileSync(path.join(dnr, "package.json"), "utf8")).version;
const stamp = /(\d{4})(\d{2})(\d{2})\d{6}/.exec(dv);
const date = stamp ? `${stamp[3]}-${stamp[2]}-${stamp[1]}` : dv;

fs.mkdirSync(out, { recursive: true });
fs.mkdirSync(tmp, { recursive: true });
fs.copyFileSync(path.join(filters, "local_script_rules.js"), path.join(tmp, "local_script_rules.js"));
fs.cpSync(path.join(root, "static"), out, { recursive: true });
fs.copyFileSync(path.join(root, "LICENSE"), path.join(out, "LICENSE"));

const common = { bundle: true, target: "chrome121", outdir: out, logLevel: "warning", charset: "utf8", legalComments: "none", absWorkingDir: root, define: { BUILD_DATE: JSON.stringify(date), global: "globalThis" } };
await build({ ...common, format: "esm", minifySyntax: true, minifyWhitespace: true, entryPoints: { background: "src/background.js" } });
await build({ ...common, format: "iife", minifySyntax: true, minifyWhitespace: true, entryPoints: { content: "src/content.js", gpc: "src/gpc.js", referrer: "src/referrer.js", picker: "src/picker.js", popup: "src/popup.js", options: "src/options.js", blocked: "src/blocked.js" } });

for (const id of [0, ...LISTS.map(l => l.id)]) {
  const rel = `declarative/ruleset_${id}/ruleset_${id}.json`, to = path.join(out, "filters", rel);
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.copyFileSync(path.join(filters, rel), to);
}
if (!fs.existsSync(path.join(out, "web-accessible-resources", "redirects"))) await copyWar(path.join(out, "web-accessible-resources"));

const manifest = {
  manifest_version: 3, name: "Lakara Shield", short_name: "Shield", version: pkg.version, minimum_chrome_version: "121",
  description: "Blokir iklan, pelacak, dan situs berisiko. Punya filter khusus situs Indonesia.",
  icons: { 16: "icons/16.png", 32: "icons/32.png", 48: "icons/48.png", 128: "icons/128.png" },
  action: { default_popup: "popup.html", default_title: "Lakara Shield", default_icon: { 16: "icons/16.png", 32: "icons/32.png" } },
  options_ui: { page: "options.html", open_in_tab: true },
  background: { service_worker: "background.js", type: "module" },
  permissions: ["declarativeNetRequest", "declarativeNetRequestFeedback", "webRequest", "webNavigation", "scripting", "storage", "unlimitedStorage", "tabs", "cookies", "contextMenus"],
  host_permissions: ["<all_urls>"],
  content_scripts: [{ matches: ["http://*/*", "https://*/*"], js: ["content.js"], all_frames: true, match_about_blank: true, run_at: "document_start" }],
  web_accessible_resources: [{ resources: ["/web-accessible-resources/*"], matches: ["http://*/*", "https://*/*"], use_dynamic_url: true }, { resources: ["blocked.html"], matches: ["http://*/*", "https://*/*"] }],
  commands: { "toggle-site": { suggested_key: { default: "Alt+Shift+S" }, description: "Buka atau tutup pintu di situs ini" } },
  declarative_net_request: { rule_resources: LISTS.map(l => ({ id: `ruleset_${l.id}`, enabled: false, path: `filters/declarative/ruleset_${l.id}/ruleset_${l.id}.json` })) }
};
fs.writeFileSync(path.join(out, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n");
console.log(`[OK] Lakara Shield v${pkg.version}, filter per ${date} -> ${out}`);

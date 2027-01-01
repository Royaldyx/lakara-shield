import { TsWebExtension, FilterList, MESSAGE_HANDLER_NAME } from "@adguard/tswebextension/mv3";
import { localScriptRules } from "../build-tmp/local_script_rules.js";
import { LISTS, DEFAULTS, siteOf, cleanHost } from "./lists.js";

const engine = new TsWebExtension("/web-accessible-resources");
TsWebExtension.setLocalScriptRules(localScriptRules);
const engineMessage = engine.getMessageHandler();

// ---------------------------------------------------------------- pengaturan
let cfg = null;
let dropped = [];
let lastError = "";
async function loadCfg() {
  if (cfg) return cfg;
  const s = await chrome.storage.local.get("cfg");
  cfg = Object.assign({}, DEFAULTS, s.cfg);
  cfg.lists = cfg.lists.filter(id => LISTS.some(l => l.id === id));
  return cfg;
}
const saveCfg = () => chrome.storage.local.set({ cfg });

function engineConfig(lists) {
  const list = new FilterList(cfg.rules || "");
  const priv = !!cfg.priv;
  return {
    staticFiltersIds: lists,
    customFilters: [],
    trustedDomains: cfg.trusted,
    allowlist: cfg.allow,
    userrules: { content: list.getContent(), conversionData: list.getConversionData() },
    logLevel: "error",
    filtersPath: "filters",
    rulesetsPath: "filters/declarative",
    declarativeLogEnabled: false,
    settings: {
      assistantUrl: "picker.js",
      gpcScriptUrl: "gpc.js",
      hideDocumentReferrerScriptUrl: "referrer.js",
      documentBlockingPageUrl: chrome.runtime.getURL("blocked.html"),
      collectStats: false, debugScriptlets: false,
      allowlistEnabled: true, allowlistInverted: false,
      filteringEnabled: true, stealthModeEnabled: priv,
      stealth: {
        hideSearchQueries: priv, sendDoNotTrack: priv, blockWebRTC: false,
        hideReferrer: false, blockChromeClientData: false,
        selfDestructFirstPartyCookies: false, selfDestructFirstPartyCookiesTime: 0,
        selfDestructThirdPartyCookies: false, selfDestructThirdPartyCookiesTime: 0
      }
    }
  };
}

// Kuota aturan statis dibagi bareng semua ekstensi di Chrome. Kalau penuh, Chrome nolak
// SEMUA daftar sekaligus, jadi lepas yang prioritasnya paling rendah sampai muat.
async function apply(first) {
  await loadCfg();
  if (cfg.paused) {
    if (engine.isStarted) await engine.stop();
    dropped = [];
    return;
  }
  let lists = cfg.lists.slice();
  dropped = []; lastError = "";
  for (;;) {
    const c = engineConfig(lists);
    const res = first && !engine.isStarted ? await engine.start(c) : engine.isStarted ? await engine.configure(c) : await engine.start(c);
    const err = res && res.staticFiltersStatus && res.staticFiltersStatus.errors || [];
    if (!err.length) break;
    lastError = String(err[0] && err[0].message || err[0]);
    if (!lists.length) break;
    const worst = lists.map(id => LISTS.find(l => l.id === id)).sort((a, b) => b.p - a.p)[0];
    lists = lists.filter(id => id !== worst.id);
    dropped.push(worst.id);
  }
  if (dropped.length) console.warn("[shield] filter dilepas karena kuota:", dropped, lastError);
}

let boot = null;
const ready = () => (boot ||= (async () => {
  await engine.initStorage();
  await apply(true);
})().catch(e => { lastError = String(e && e.message || e); console.error("[shield] gagal mulai:", e); }));

let chain = Promise.resolve();
function change(fn) {
  const run = chain.then(async () => { await ready(); await fn(); await saveCfg(); await apply(); await paintAll(); });
  chain = run.catch(() => {});
  return run;
}

// ---------------------------------------------------------------- hitungan
const tabs = new Map(); // tabId -> { n, hosts }
let stats = null, statDirty = 0, saveT = null;
const today = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
let restored = null;
const restore = () => (restored ||= (async () => {
  const [a, b] = await Promise.all([chrome.storage.session.get("tabs"), chrome.storage.local.get("stats")]);
  for (const [k, v] of a.tabs || []) if (!tabs.has(k)) tabs.set(k, v);
  stats = Object.assign({ total: 0, since: Date.now(), day: today(), dayN: 0 }, b.stats);
})());
function flushSoon() {
  if (saveT) return;
  saveT = setTimeout(async () => {
    saveT = null;
    await restore();
    if (stats.day !== today()) { stats.day = today(); stats.dayN = 0; }
    stats.total += statDirty; stats.dayN += statDirty; statDirty = 0;
    chrome.storage.local.set({ stats });
    chrome.storage.session.set({ tabs: [...tabs] }).catch(() => {});
  }, 500);
}
async function paint(tabId) {
  await loadCfg(); await restore();
  const t = tabs.get(tabId);
  let tab; try { tab = await chrome.tabs.get(tabId); } catch { return; }
  const off = cfg.paused || isAllowed(siteOf(tab.url));
  const text = off ? "off" : cfg.badge && t && t.n ? (t.n > 999 ? "999+" : String(t.n)) : "";
  chrome.action.setBadgeBackgroundColor({ tabId, color: off ? "#6b7080" : "#3358ff" }).catch(() => {});
  chrome.action.setBadgeTextColor({ tabId, color: "#ffffff" }).catch(() => {});
  chrome.action.setBadgeText({ tabId, text }).catch(() => {});
}
async function paintAll() { for (const t of await chrome.tabs.query({})) paint(t.id); }
const isAllowed = h => !!h && cfg.allow.some(a => h === a || h.endsWith("." + a));

const paintT = new Map();
const SELF = chrome.runtime.getURL("");
function count(d) {
  if (d.tabId < 0 || !/^(https?|wss?):/.test(d.url)) return;
  statDirty++;
  restore().then(() => {
    const t = tabs.get(d.tabId) || { n: 0, hosts: {} };
    t.n++;
    let h = ""; try { h = new URL(d.url).hostname.replace(/^www\./, ""); } catch {}
    if (h && (t.hosts[h] || Object.keys(t.hosts).length < 60)) t.hosts[h] = (t.hosts[h] || 0) + 1;
    tabs.set(d.tabId, t);
    flushSoon();
    if (!paintT.has(d.tabId)) paintT.set(d.tabId, setTimeout(() => { paintT.delete(d.tabId); paint(d.tabId); }, 250));
  });
}
chrome.webRequest.onErrorOccurred.addListener(d => { if (d.error === "net::ERR_BLOCKED_BY_CLIENT") count(d); }, { urls: ["<all_urls>"] });
// Sebagian skrip iklan diganti versi kosong biar situsnya nggak error. Itu juga dihitung ditahan.
chrome.webRequest.onBeforeRedirect.addListener(d => { if (d.redirectUrl.startsWith(SELF)) count(d); }, { urls: ["<all_urls>"] });

chrome.webNavigation.onBeforeNavigate.addListener(d => {
  if (d.frameId !== 0) return;
  restore().then(() => { tabs.delete(d.tabId); flushSoon(); });
});
chrome.webNavigation.onCommitted.addListener(d => { if (d.frameId === 0) paint(d.tabId); });
chrome.tabs.onRemoved.addListener(id => { restore().then(() => { tabs.delete(id); flushSoon(); }); });

// ---------------------------------------------------------------- pilih elemen
const startPicker = tabId => chrome.scripting.executeScript({ target: { tabId }, files: ["picker.js"] });
const addRule = rule => change(() => {
  const lines = cfg.rules.split("\n").map(s => s.trim()).filter(Boolean);
  if (!lines.includes(rule)) lines.push(rule);
  cfg.rules = lines.join("\n");
});

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({ id: "pick", title: "Blokir elemen di halaman ini", contexts: ["all"], documentUrlPatterns: ["http://*/*", "https://*/*"] });
  });
  ready().then(paintAll);
});
chrome.runtime.onStartup.addListener(() => { ready(); });
chrome.contextMenus.onClicked.addListener((i, tab) => { if (i.menuItemId === "pick" && tab) startPicker(tab.id).catch(() => {}); });

const toggleSite = (host, on) => change(() => {
  cfg.allow = cfg.allow.filter(a => !(host === a || host.endsWith("." + a)));
  if (!on) cfg.allow.push(host);
});
chrome.commands.onCommand.addListener(async cmd => {
  if (cmd !== "toggle-site") return;
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const h = tab && siteOf(tab.url);
  if (!h) return;
  await loadCfg();
  await toggleSite(h, isAllowed(h));
  chrome.tabs.reload(tab.id);
});

// ---------------------------------------------------------------- pesan
async function state(tabId) {
  await Promise.all([ready(), restore(), loadCfg()]);
  let tab = null; try { if (tabId != null) tab = await chrome.tabs.get(tabId); } catch {}
  const host = siteOf(tab && tab.url);
  const t = tabs.get(tabId) || { n: 0, hosts: {} };
  return {
    cfg, host, allowed: isAllowed(host), n: t.n,
    hosts: Object.entries(t.hosts).sort((a, b) => b[1] - a[1]).slice(0, 4), more: Math.max(0, Object.keys(t.hosts).length - 4),
    stats: { total: stats.total + statDirty, dayN: (stats.day === today() ? stats.dayN : 0) + statDirty, since: stats.since },
    dropped, lastError, version: chrome.runtime.getManifest().version, built: BUILD_DATE
  };
}
const fromOwnPage = s => !!s.url && s.url.startsWith(chrome.runtime.getURL(""));
const handlers = {
  state: m => state(m.tabId),
  site: async m => { await toggleSite(cleanHost(m.host), m.on); return state(m.tabId); },
  pause: async m => { await change(() => { cfg.paused = !!m.on; }); return state(m.tabId); },
  list: async m => { await change(() => { cfg.lists = cfg.lists.filter(i => i !== m.id); if (m.on) cfg.lists.push(m.id); }); return state(); },
  allow: async m => { await change(() => { cfg.allow = [...new Set(m.hosts.map(cleanHost).filter(Boolean))]; }); return state(); },
  rules: async m => { await change(() => { cfg.rules = String(m.text || ""); }); return state(); },
  opt: async m => { await change(() => { if (m.key === "priv" || m.key === "badge") cfg[m.key] = !!m.on; }); return state(); },
  trust: async m => { await change(() => { const h = cleanHost(m.host); if (h && !cfg.trusted.includes(h)) cfg.trusted.push(h); }); return { ok: true }; },
  import: async m => {
    const d = m.data || {};
    await change(() => {
      if (Array.isArray(d.lists)) cfg.lists = d.lists.filter(id => LISTS.some(l => l.id === id));
      if (Array.isArray(d.allow)) cfg.allow = [...new Set(d.allow.map(cleanHost).filter(Boolean))];
      if (typeof d.rules === "string") cfg.rules = d.rules;
      for (const k of ["priv", "badge"]) if (typeof d[k] === "boolean") cfg[k] = d[k];
    });
    return state();
  },
  pick: async m => { await startPicker(m.tabId); return { ok: true }; }
};
chrome.runtime.onMessage.addListener((m, sender, reply) => {
  if (!m) return false;
  if (m.handlerName === MESSAGE_HANDLER_NAME) {
    ready().then(() => engineMessage(m, sender)).then(reply, () => reply());
    return true;
  }
  if (m.shield === "addRule") { // dari picker di halaman, cuma boleh nyembunyiin elemen di situsnya sendiri
    const host = siteOf(sender.tab && sender.tab.url);
    const sel = String(m.selector || "");
    if (!host || !sel || sel.length > 1000 || /[\n\r{}]/.test(sel)) { reply({ ok: false }); return false; }
    addRule(host + "##" + sel).then(() => reply({ ok: true }), () => reply({ ok: false }));
    return true;
  }
  if (handlers[m.shield] && fromOwnPage(sender)) {
    handlers[m.shield](m).then(reply, e => reply({ error: String(e && e.message || e) }));
    return true;
  }
  return false;
});

ready();

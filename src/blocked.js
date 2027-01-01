const q = new URLSearchParams(location.search), url = q.get("url") || "";
const $ = s => document.querySelector(s);
let host = ""; try { const u = new URL(url); if (/^https?:$/.test(u.protocol)) host = u.hostname; } catch {}
$("#h").textContent = (host || "Halaman ini") + " ditahan"; $("#u").textContent = url;
$("#back").onclick = async () => { if (history.length > 2) history.go(-2); else { const t = await chrome.tabs.getCurrent(); chrome.tabs.create({}); chrome.tabs.remove(t.id); } };
$("#go").hidden = !host;
$("#go").onclick = async () => { $("#go").disabled = true; await chrome.runtime.sendMessage({ shield: "trust", host }); location.replace(url); };

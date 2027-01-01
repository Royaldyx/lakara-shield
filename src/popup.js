import { LISTS } from "./lists.js";
const $ = s => document.querySelector(s);
const nf = new Intl.NumberFormat("id-ID");
const send = m => chrome.runtime.sendMessage(m);
let tabId, st, touched = false;

function render(s) {
  if (!s || s.error) { $("#hint").textContent = "Gagal baca status. Tutup lalu buka lagi popup ini."; return; }
  st = s;
  const web = !!s.host, on = web && !s.allowed && !s.cfg.paused;
  const g = $("#gate");
  g.setAttribute("aria-pressed", String(on));
  g.setAttribute("aria-label", web ? (on ? "Izinkan iklan di " : "Blokir iklan di ") + s.host : "Halaman ini tidak bisa disaring");
  g.disabled = !web || s.cfg.paused;
  $("#host").textContent = s.host; $("#n").textContent = nf.format(s.n);
  $("#oT").textContent = !web ? "Halaman bawaan browser" : s.cfg.paused ? "Lagi dijeda" : s.host;
  $("#oD").textContent = !web ? "Chrome nggak ngizinin ekstensi jalan di sini." : s.cfg.paused ? "Semua situs dibiarkan lewat." : "Iklan di situs ini dibiarkan lewat.";
  $("#hint").textContent = touched ? "Muat ulang biar kerasa di halaman" : !web || s.cfg.paused ? "" : on ? "Klik pintunya buat izinkan situs ini" : "Klik buat nutup pintunya lagi";
  $("#hint").parentElement.hidden = !$("#hint").textContent;
  $("#reload").hidden = !touched;
  const who = $("#who"); who.replaceChildren(); who.hidden = !on;
  if (on && !s.hosts.length) { const p = document.createElement("p"); p.textContent = "Belum ada yang ditahan di sini."; who.append(p); }
  for (const [h, n] of s.hosts) {
    const li = document.createElement("li"), a = document.createElement("span"), b = document.createElement("em");
    a.textContent = a.title = h; b.textContent = nf.format(n); li.append(a, b); who.append(li);
  }
  if (on && s.more) { const p = document.createElement("p"); p.textContent = `dan ${s.more} alamat lain`; who.append(p); }
  $("#pick").disabled = !on;
  $("#tot").textContent = `Hari ini ${nf.format(s.stats.dayN)} ditahan`;
  $("#pause").checked = s.cfg.paused;
  const names = s.dropped.map(id => LISTS.find(l => l.id === id).n);
  $("#warn").hidden = !names.length && !s.lastError;
  $("#warn").textContent = names.length ? `Kuota filter Chrome penuh, jadi ini dimatikan: ${names.join(", ")}. Biasanya karena ada ad blocker lain yang masih nyala.` : s.lastError ? "Filter gagal dimuat: " + s.lastError : "";
}
$("#gate").onclick = async () => { const on = st.allowed; touched = true; $("#gate").setAttribute("aria-pressed", String(on)); render(await send({ shield: "site", host: st.host, on, tabId })); };
$("#pause").onchange = async e => { touched = !!st.host; e.target.disabled = true; render(await send({ shield: "pause", on: e.target.checked, tabId })); e.target.disabled = false; };
$("#reload").onclick = () => { chrome.tabs.reload(tabId); window.close(); };
$("#opt").onclick = () => { chrome.runtime.openOptionsPage(); window.close(); };
$("#pick").onclick = async () => { const r = await send({ shield: "pick", tabId }); if (r && r.ok) window.close(); else $("#hint").textContent = "Halaman ini nggak bisa dipilih elemennya."; };
(async () => {
  const q = new URLSearchParams(location.search).get("tab");
  tabId = q ? +q : (await chrome.tabs.query({ active: true, currentWindow: true }))[0]?.id;
  render(await send({ shield: "state", tabId }));
  setInterval(async () => { if (!touched) render(await send({ shield: "state", tabId })); }, 1200);
})();

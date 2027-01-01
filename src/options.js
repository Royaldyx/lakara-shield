import { LISTS, GROUPS } from "./lists.js";
const $ = s => document.querySelector(s);
const nf = new Intl.NumberFormat("id-ID");
const send = m => chrome.runtime.sendMessage(m);
const el = (t, txt, c) => { const e = document.createElement(t); if (txt) e.textContent = txt; if (c) e.className = c; return e; };
const say = (id, t) => { $(id).textContent = t; setTimeout(() => { $(id).textContent = ""; }, 3500); };
let st;
function render(s, texts) {
  if (!s || s.error) return s;
  st = s;
  $("#sum").textContent = `${nf.format(s.stats.total)} permintaan ditahan sejak ${new Date(s.stats.since).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}`;
  $("#warn").hidden = !s.dropped.length && !s.lastError;
  $("#warn").textContent = s.dropped.length ? "Kuota filter Chrome penuh, jadi sebagian filter di bawah nggak aktif. Matikan ad blocker lain, lalu muat ulang ekstensi ini." : s.lastError;
  const box = $("#lists"); box.replaceChildren();
  for (const [g, name] of Object.entries(GROUPS)) {
    box.append(el("h3", name));
    for (const l of LISTS.filter(x => x.g === g)) {
      const r = el("label", "", "r"), d = el("div", l.n), i = el("input", "", "sw");
      if (l.d) d.append(el("small", l.d));
      if (s.dropped.includes(l.id)) d.append(el("small", "Nggak aktif, kuota Chrome penuh", "w0"));
      i.type = "checkbox"; i.checked = s.cfg.lists.includes(l.id);
      i.onchange = async () => { document.querySelectorAll("#lists .sw").forEach(x => (x.disabled = true)); render(await send({ shield: "list", id: l.id, on: i.checked })); };
      r.append(d, i); box.append(r);
    }
  }
  document.querySelectorAll("[data-opt]").forEach(i => { i.checked = !!s.cfg[i.dataset.opt]; i.onchange = async () => render(await send({ shield: "opt", key: i.dataset.opt, on: i.checked })); });
  if (texts) { $("#allow").value = s.cfg.allow.join("\n"); $("#rules").value = s.cfg.rules; }
  $("#foot").textContent = `Versi ${s.version}, filter per ${s.built}. Mesin filter: AdGuard tswebextension, lisensi GPL-3.0. Lakara Shield tidak berafiliasi dengan AdGuard atau uBlock Origin.`;
}
$("#sAllow").onclick = async () => { render(await send({ shield: "allow", hosts: $("#allow").value.split("\n") })); $("#allow").value = st.cfg.allow.join("\n"); say("#mAllow", "Tersimpan"); };
$("#sRules").onclick = async () => { const r = await send({ shield: "rules", text: $("#rules").value }); render(r); say("#mRules", r && r.error ? "Gagal: " + r.error : "Tersimpan"); };
$("#exp").onclick = () => {
  const { lists, allow, rules, priv, badge } = st.cfg;
  const a = el("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify({ lists, allow, rules, priv, badge }, null, 2)], { type: "application/json" }));
  a.download = "lakara-shield-cadangan.json"; a.click();
};
$("#imp").onclick = () => $("#file").click();
$("#file").onchange = async e => {
  const f = e.target.files[0]; e.target.value = ""; if (!f) return;
  try { render(await send({ shield: "import", data: JSON.parse(await f.text()) }), true); say("#mImp", "Cadangan dipulihkan"); } catch { say("#mImp", "File ini bukan cadangan yang valid"); }
};
send({ shield: "state" }).then(s => render(s, true));

// Pilih elemen di halaman, atur lebar pilihannya, lalu sembunyikan permanen.
(() => {
  if (window.__lkShieldPicker) { window.__lkShieldPicker(); return; }
  const host = document.createElement("div");
  host.style.cssText = "all:initial;position:fixed;inset:0;z-index:2147483647;pointer-events:none";
  const root = host.attachShadow({ mode: "closed" });
  root.innerHTML = `<style>
    *{box-sizing:border-box;margin:0}
    .box{position:fixed;border:2px solid #3358ff;background:rgba(51,88,255,.22);border-radius:3px;display:none}
    .bar{position:fixed;left:50%;bottom:20px;transform:translateX(-50%);width:min(440px,calc(100vw - 24px));pointer-events:auto;
      background:#0d0f14;color:#eef0f4;border-radius:14px;padding:14px;font:13px/1.45 system-ui,"Segoe UI",sans-serif;box-shadow:0 14px 44px rgba(0,0,0,.45)}
    .bar.top{bottom:auto;top:20px}
    p{font-weight:600}
    code{display:block;margin-top:8px;padding:8px 10px;border-radius:8px;background:#1a1d26;font:12px/1.4 ui-monospace,Consolas,monospace;color:#aeb6ca;word-break:break-all;max-height:52px;overflow:auto}
    label{display:flex;align-items:center;gap:10px;margin-top:10px;color:#aeb6ca;font-size:12px}
    input{flex:1;accent-color:#3358ff}
    .row{display:flex;gap:8px;margin-top:12px}
    button{all:unset;cursor:pointer;padding:9px 14px;border-radius:9px;font-weight:600;background:#1f2330;color:#eef0f4}
    button.go{background:#3358ff;color:#fff;margin-left:auto}
    button:focus-visible{outline:2px solid #fff;outline-offset:2px}
    [hidden]{display:none!important}
  </style><div class="box"></div>
  <div class="bar" role="dialog" aria-label="Blokir elemen"><p>Klik bagian yang mau dihilangkan</p>
    <div class="set" hidden><code></code><label>Sempit<input type="range" min="0" value="0" aria-label="Lebar pilihan">Lebar</label></div>
    <div class="row"><button class="x">Batal</button><button class="again" hidden>Pilih ulang</button><button class="go" hidden>Hilangkan</button></div>
  </div>`;
  const q = s => root.querySelector(s);
  const box = q(".box"), bar = q(".bar"), title = q("p"), set = q(".set"), code = q("code"), range = q("input"), go = q(".go"), again = q(".again");
  document.documentElement.appendChild(host);
  let path = [], cur = null, locked = false;

  const uniq = s => { try { return document.querySelectorAll(s).length; } catch { return 0; } };
  // Nama kelas acak dari build tool berubah tiap rilis, jadi jangan diandalkan
  const stable = c => c.length > 2 && c.length < 40 && !/\d{3,}|^(css|sc|jsx|_)[-_]?|[A-Z].*\d|\d.*[A-Z]/.test(c);
  function selector(el) {
    if (el.id && stable(el.id) && uniq("#" + CSS.escape(el.id)) === 1) return "#" + CSS.escape(el.id);
    const tag = el.tagName.toLowerCase();
    const cls = [...el.classList].filter(stable).slice(0, 3);
    if (cls.length) {
      const s = tag + cls.map(c => "." + CSS.escape(c)).join("");
      if (uniq(s) <= 12) return s;
    }
    for (const a of ["data-ad", "data-ad-slot", "data-testid", "aria-label", "src", "href"]) {
      const v = el.getAttribute(a);
      if (v && v.length < 120 && !/["\\\n]/.test(v)) { const s = `${tag}[${a}="${v}"]`; if (uniq(s) === 1) return s; }
    }
    const p = el.parentElement;
    if (!p || p === document.body || p === document.documentElement) return `${tag}:nth-of-type(${nth(el)})`.replace(/^/, p ? p.tagName.toLowerCase() + " > " : "");
    return selector(p) + " > " + `${tag}:nth-of-type(${nth(el)})`;
  }
  const nth = el => { let n = 1, s = el; while ((s = s.previousElementSibling)) if (s.tagName === el.tagName) n++; return n; };
  function frame(el) {
    if (!el) { box.style.display = "none"; return; }
    const r = el.getBoundingClientRect();
    Object.assign(box.style, { display: "block", left: r.left + "px", top: r.top + "px", width: r.width + "px", height: r.height + "px" });
    bar.classList.toggle("top", r.top > innerHeight * .55);
  }
  const at = e => document.elementsFromPoint(e.clientX, e.clientY).find(x => x !== host && x !== document.documentElement && x !== document.body);
  const inBar = e => e.composedPath().includes(host);
  const move = e => { if (!locked && !inBar(e)) { cur = at(e); frame(cur); } };
  const stop = e => { if (!inBar(e)) { e.preventDefault(); e.stopImmediatePropagation(); } };
  function click(e) {
    if (inBar(e)) return;
    stop(e);
    if (locked) return;
    cur = at(e); if (!cur) return;
    path = []; for (let x = cur; x && x !== document.body && x !== document.documentElement; x = x.parentElement) path.push(x);
    locked = true; range.max = Math.max(0, path.length - 1); range.value = 0; show();
  }
  function show() {
    cur = path[+range.value]; frame(cur);
    const s = selector(cur), n = uniq(s);
    code.textContent = s; title.textContent = n > 1 ? `Hilangkan ${n} elemen yang sama?` : "Hilangkan yang ini?";
    set.hidden = go.hidden = again.hidden = false;
  }
  function reset() { locked = false; set.hidden = go.hidden = again.hidden = true; title.textContent = "Klik bagian yang mau dihilangkan"; frame(null); }
  const key = e => { if (e.key === "Escape") { stop(e); close(); } };
  const scroll = () => frame(cur);
  const EV = ["pointerdown", "mousedown", "pointerup", "mouseup", "touchstart"];
  function close() {
    removeEventListener("mousemove", move, true); removeEventListener("click", click, true); removeEventListener("keydown", key, true);
    removeEventListener("scroll", scroll, true); EV.forEach(n => removeEventListener(n, stop, true));
    host.remove(); delete window.__lkShieldPicker;
  }
  addEventListener("mousemove", move, true); addEventListener("click", click, true); addEventListener("keydown", key, true);
  addEventListener("scroll", scroll, true); EV.forEach(n => addEventListener(n, stop, { capture: true, passive: false }));
  range.oninput = show; again.onclick = reset; q(".x").onclick = close;
  go.onclick = async () => {
    const s = code.textContent; go.textContent = "Nyimpen…";
    const r = await chrome.runtime.sendMessage({ shield: "addRule", selector: s }).catch(() => null);
    if (r && r.ok) { document.querySelectorAll(s).forEach(x => x.style.setProperty("display", "none", "important")); close(); }
    else { go.textContent = "Hilangkan"; title.textContent = "Gagal nyimpen. Coba pilih elemen lain."; }
  };
  window.__lkShieldPicker = close;
})();

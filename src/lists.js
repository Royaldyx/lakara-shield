// Daftar filter yang ikut dibundel. id = id filter di registry AdGuard.
// `p` = prioritas: kalau kuota aturan Chrome penuh, angka terbesar dilepas duluan.
export const LISTS = [
  { id: 2, g: "iklan", p: 0, on: true, n: "Iklan umum", d: "EasyList, uBlock filters, dan AdGuard Base jadi satu" },
  { id: 120, g: "iklan", p: 1, on: true, n: "Iklan Indonesia", d: "AdBlockID, khusus situs lokal" },
  { id: 3, g: "privasi", p: 5, on: true, n: "Pelacak", d: "Analytics, piksel, dan skrip pengintai" },
  { id: 17, g: "privasi", p: 3, on: true, n: "Kode pelacak di link", d: "Buang utm_, fbclid, gclid, dan sejenisnya" },
  { id: 257, g: "aman", p: 2, on: true, n: "Situs berisiko", d: "uBlock Badware risks" },
  { id: 256, g: "aman", p: 2, on: true, n: "Situs penipuan", d: "Scam Blocklist" },
  { id: 208, g: "aman", p: 6, on: false, n: "Link malware aktif", d: "URLhaus, daftar besar" },
  { id: 19, g: "ganggu", p: 4, on: false, n: "Popup", d: "Ajakan newsletter, promo, izin notifikasi" },
  { id: 18, g: "ganggu", p: 4, on: false, n: "Banner cookie", d: "Kotak persetujuan cookie" },
  { id: 20, g: "ganggu", p: 4, on: false, n: "Ajakan pasang aplikasi", d: "Banner \"buka di aplikasi\"" },
  { id: 22, g: "ganggu", p: 4, on: false, n: "Widget chat", d: "Gelembung chat dan widget melayang" },
  { id: 21, g: "ganggu", p: 4, on: false, n: "Gangguan lain", d: "Sisa elemen yang ngeganggu bacaan" },
  { id: 4, g: "ganggu", p: 4, on: false, n: "Tombol medsos", d: "Tombol like dan share di situs lain" },
  { id: 7, g: "bahasa", p: 7, on: false, n: "Jepang" },
  { id: 227, g: "bahasa", p: 7, on: false, n: "Korea" },
  { id: 224, g: "bahasa", p: 7, on: false, n: "Mandarin" },
  { id: 202, g: "bahasa", p: 7, on: false, n: "Thailand" },
  { id: 214, g: "bahasa", p: 7, on: false, n: "Vietnam" },
  { id: 253, g: "bahasa", p: 7, on: false, n: "India" },
  { id: 1, g: "bahasa", p: 7, on: false, n: "Rusia" },
  { id: 9, g: "bahasa", p: 7, on: false, n: "Spanyol dan Portugis" }
];
export const GROUPS = { iklan: "Iklan", privasi: "Privasi", aman: "Keamanan", ganggu: "Gangguan", bahasa: "Situs berbahasa asing" };
export const DEFAULTS = {
  paused: false,
  lists: LISTS.filter(l => l.on).map(l => l.id),
  allow: [], rules: "", trusted: [], priv: false, badge: true
};
export const siteOf = url => {
  try {
    const u = new URL(url);
    return /^https?:$/.test(u.protocol) ? u.hostname.replace(/^www\./, "") : "";
  } catch { return ""; }
};
export const cleanHost = s => {
  s = String(s || "").trim().toLowerCase();
  if (!s) return "";
  try { s = new URL(/^[a-z]+:\/\//.test(s) ? s : "http://" + s).hostname; } catch { return ""; }
  return s.replace(/^www\./, "");
};

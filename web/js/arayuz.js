/* =====================================================
   NILUES – Ortak arayüz parçaları: form penceresi, durum
   ===================================================== */
"use strict";

/* ---------- Form penceresi ---------- */
function pencere(html) { $("#modal-icerik").innerHTML = html; $("#modal").classList.remove("gizli"); }
function kapat() { $("#modal").classList.add("gizli"); $("#modal-icerik").innerHTML = ""; }
$("#modal").addEventListener("click", e => { if (e.target.id === "modal") kapat(); });

function form(baslik, alanlar, deger, kaydet, sil) {
  deger = deger || {};
  const alan = a => {
    const v = deger[a.k] ?? a.vars ?? "";
    let g;
    if (a.tip === "secim") g = `<select name="${a.k}">${a.secenek.map(([k, l]) => `<option value="${esc(k)}" ${String(k) === String(v) ? "selected" : ""}>${esc(l)}</option>`).join("")}</select>`;
    else if (a.tip === "metin") g = `<textarea name="${a.k}" rows="2">${esc(v)}</textarea>`;
    else g = `<input name="${a.k}" type="${a.tip === "number" ? "text" : (a.tip || "text")}" value="${esc(v)}" ${a.tip === "number" ? 'inputmode="decimal"' : ""} ${a.zorunlu ? "required" : ""} ${a.odak ? "autofocus" : ""}>`;
    return `<div class="alan"><label>${a.etiket}</label>${g}</div>`;
  };
  const ana = alanlar.filter(a => !a.ek), ek = alanlar.filter(a => a.ek);
  pencere(`<h2>${baslik}</h2><form id="frm">${ana.map(alan).join("")}${ek.length ? `<details class="dahafazla"><summary>Daha fazla</summary>${ek.map(alan).join("")}</details>` : ""}<div class="butonlar">${sil ? '<button type="button" class="btn tehlike" id="frm-sil">Sil</button><span class="bos"></span>' : ""}<button type="button" class="btn ikincil" onclick="kapat()">Vazgeç</button><button class="btn">Kaydet</button></div></form>`);
  const od = document.querySelector("#frm [autofocus]"); if (od) setTimeout(() => od.focus(), 50);
  $("#frm").onsubmit = async e => {
    e.preventDefault();
    const fd = new FormData(e.target), v = {};
    alanlar.forEach(a => { let x = fd.get(a.k); if (a.tip === "number") x = sayiOku(x); if (a.bool) x = x === "true"; if (a.bosNull && x === "") x = null; v[a.k] = x; });
    try { await kaydet(v); kapat(); toast("Kaydedildi"); ciz(); } catch (er) { hata(er); }
  };
  if (sil) $("#frm-sil").onclick = async () => { if (!confirm("Silinsin mi?")) return; try { await sil(); kapat(); toast("Silindi"); ciz(); } catch (er) { hata(er); } };
}
const detay = h => `<details class="detay"><summary>Hesap detayı</summary><div class="formul">${h}</div></details>`;
const altMenu = (an, l) => `<div class="alt">${l.map(([k, t]) => `<button class="${S[an] === k ? "aktif" : ""}" onclick="S.${an}='${k}';ciz()">${t}</button>`).join("")}</div>`;
const tikla = (kosul, f) => kosul ? `onclick="${f}" style="cursor:pointer"` : "";

/* ---------- Uygulama durumu ---------- */
const S = { sekme: "bugun", ay: buAy(), gun: bugun(), pSekme: "liste", paSekme: "satis", rSekme: "ozet", gKat: "" };
const ayCubugu = () => `<button class="btn ikincil kucuk" onclick="S.ay=ayKaydir(S.ay,-1);ciz()">‹</button><b style="min-width:110px;text-align:center">${ayAdi(S.ay)}</b><button class="btn ikincil kucuk" onclick="S.ay=ayKaydir(S.ay,1);ciz()">›</button>`;

/* =====================================================
   NILUES – Personel: çalışanlar, vardiya, puantaj, izin & tatil, maaş, belgeler
   ===================================================== */
"use strict";

/* ---------- Personel ana ekranı, çalışanlar, günlük kayıt, avans, maaş ---------- */
async function personelGorunum() {
  const f = { liste: pListe, vardiya: pVardiya, puantaj: pPuantaj, izin: pIzin, aysonu: pAySonu }[S.pSekme] || pListe;
  return altMenu("pSekme", [["liste", "Çalışanlar"], ["vardiya", "Vardiya"], ["puantaj", "Puantaj"], ["izin", "İzin & tatil"], ["aysonu", "Maaş & avans"]]) + await f();
}
async function pListe() {
  const r = await DB.liste("personel", { sira: "ad" });
  return `<div class="satir"><b>${r.filter(x => x.aktif).length} aktif çalışan</b><span class="bos"></span>${yazabilir() ? '<button class="btn" onclick="personelForm()">+ Çalışan ekle</button>' : ""}</div>
  <div class="kart">${r.length ? r.map(p => `<div class="pkart"><div class="ad">${esc(p.ad)} ${p.aktif ? "" : '<span class="etiket pasif">ayrıldı</span>'}<small>${p.tip === "aylik" ? "Aylık maaşlı · " + TL(p.aylik_maas) : "Part-time · " + TL(p.saatlik_ucret) + " / saat"}${p.giris_tarihi ? " · Giriş " + tarihTR(p.giris_tarihi) : ""}</small></div>
  ${p.telefon ? `<a class="btn ikincil kucuk" style="text-decoration:none" href="tel:${esc(p.telefon)}">📞</a>` : ""}
  <button class="btn ikincil kucuk" onclick="belgeler(${p.id})">📄 Belgeler</button>
  ${yazabilir() ? `<button class="ikon" onclick="personelForm(${ref(p)})">✏️</button>` : ""}</div>`).join("") : '<div class="soluk">Henüz çalışan yok.</div>'}</div>`;
}
function personelForm(x) {
  form(x ? "Çalışanı düzenle" : "Yeni çalışan", [
    { k: "ad", etiket: "Ad soyad", zorunlu: true },
    { k: "telefon", etiket: "Telefon", tip: "tel", ek: true },
    { k: "giris_tarihi", etiket: "İşe giriş tarihi (izin hesabı için)", tip: "date", bosNull: true },
    { k: "tip", etiket: "Çalışma tipi", tip: "secim", secenek: [["aylik", "Aylık maaşlı"], ["parttime", "Part-time (saatlik)"]] },
    { k: "aylik_maas", etiket: "Aylık maaş (₺)", tip: "number" },
    { k: "saatlik_ucret", etiket: "Saatlik ücret (₺)", tip: "number" },
    { k: "mesai_ucreti", etiket: "Mesai saat ücreti (₺) – boş/0 ise otomatik (normal saat × 1,5)", tip: "number", ek: true },
    { k: "izin_gun", etiket: "Yıllık izin hakkı (gün) – boş/0 ise kanuni süre", tip: "number", ek: true },
    { k: "izin_devir", etiket: "Önceden kalan izin (gün)", tip: "number", ek: true },
    { k: "aktif", etiket: "Durum", tip: "secim", secenek: [["true", "Çalışıyor"], ["false", "Ayrıldı"]], bool: true, vars: "true", ek: true }
  ], x ? { ...x, aktif: String(x.aktif) } : null, v => x ? DB.guncelle("personel", x.id, v) : DB.ekle("personel", v), x && (() => DB.sil("personel", x.id)));
  const tip = $('#frm [name="tip"]'), m = $('#frm [name="aylik_maas"]').parentNode, u = $('#frm [name="saatlik_ucret"]').parentNode;
  const goster = () => { m.style.display = tip.value === "aylik" ? "" : "none"; u.style.display = tip.value === "aylik" ? "none" : ""; };
  tip.onchange = goster; goster();
}

function puantajSatirlari(per, pua, vardH, t) {
  t = t || S.gun; const vard = vardH.filter(x => x.tarih === t);
  const liste = per.filter(p => p.aktif || pua.some(x => x.personel_id == p.id));
  const mesai = (p, k) => `<div class="mesai-satir"><span>Fazla mesai</span><input data-m="${p.id}" inputmode="decimal" placeholder="0" value="${k && Number(k.mesai) ? sayi(k.mesai) : ""}"><span>saat</span></div>`;
  return liste.map(p => {
    const k = pua.find(x => x.personel_id == p.id), v = vard.filter(x => x.personel_id == p.id);
    const plan = v.length ? `Vardiya ${v.map(x => x.baslangic.slice(0, 5) + "–" + x.bitis.slice(0, 5)).join(", ")}` : "";
    const haftaPlan = vardH.some(x => x.personel_id == p.id), vars = k ? k.durum : (!v.length && haftaPlan ? "hafta_tatili" : "calisti");
    if (p.tip === "aylik") return `<div class="pkart"><div class="ad">${esc(p.ad)}<small>${plan || (vars === "hafta_tatili" && !k ? "Vardiyası yok → hafta tatili" : "Aylık maaşlı")}</small></div><select data-p="${p.id}" data-tip="aylik">${Object.entries(DURUM).map(([d, l]) => `<option value="${d}" ${vars === d ? "selected" : ""}>${l}</option>`).join("")}</select>${mesai(p, k)}</div>`;
    const g = k ? (k.giris || "").slice(0, 5) : (v[0] ? v[0].baslangic.slice(0, 5) : ""), c = k ? (k.cikis || "").slice(0, 5) : (v[0] ? v[v.length - 1].bitis.slice(0, 5) : "");
    return `<div class="pkart"><div class="ad">${esc(p.ad)}<small>${plan || "Part-time"}${!k && v.length ? " · plandan dolduruldu" : ""}</small></div><div class="saatler"><input type="time" data-p="${p.id}" data-g value="${g}" oninput="saatGoster(${p.id})"><span>–</span><input type="time" data-p="${p.id}" data-c value="${c}" oninput="saatGoster(${p.id})"><b id="saat-${p.id}">${saatHesapla(g, c) ? sayi(saatHesapla(g, c)) + " sa" : ""}</b></div>${mesai(p, k)}</div>`;
  }).join("");
}
function gunKaydir(k) { S.gun = gunEkle(S.gun, k); ciz(); }
function saatGoster(id) { const g = document.querySelector(`[data-p="${id}"][data-g]`).value, c = document.querySelector(`[data-p="${id}"][data-c]`).value; const s = saatHesapla(g, c); $("#saat-" + id).textContent = s ? sayi(s) + " sa" : ""; }
const mesaiOku = id => { const el = document.querySelector(`#gunluk [data-m="${id}"]`); return el ? sayiOku(el.value) : 0; };
async function gunlukKaydet() {
  try {
    const t = S.gun, mevcut = await DB.liste("puantaj", { esit: { tarih: t } });
    for (const el of document.querySelectorAll('#gunluk [data-tip="aylik"]'))
      await DB.upsert("puantaj", { personel_id: Number(el.dataset.p), tarih: t, durum: el.value, giris: null, cikis: null, saat: 0, mesai: mesaiOku(el.dataset.p) }, ["personel_id", "tarih"]);
    for (const el of document.querySelectorAll("#gunluk [data-g]")) {
      const id = Number(el.dataset.p), c = document.querySelector(`[data-p="${id}"][data-c]`).value, g = el.value;
      const eski = mevcut.find(x => x.personel_id == id);
      const m = mesaiOku(id);
      if ((g && c) || m) await DB.upsert("puantaj", { personel_id: id, tarih: t, durum: "calisti", giris: g || null, cikis: c || null, saat: saatHesapla(g, c), mesai: m }, ["personel_id", "tarih"]);
      else if (eski) await DB.sil("puantaj", eski.id);
    }
  } catch (e) { hata(e); throw e; }
}

function avansListesi(r, per) {
  const ad = id => (per.find(p => p.id == id) || {}).ad || "?";
  return `<div class="kart"><div class="satir" style="margin:0 0 6px"><h3 style="flex:1;margin:0">Avanslar · ${TL(topla(r, "tutar"))}</h3>${yazabilir() ? '<button class="btn kucuk" onclick="avansForm()">+ Avans ver</button>' : ""}</div>
  ${r.map(x => `<div class="pkart"><div class="ad">${esc(ad(x.personel_id))}<small>${tarihTR(x.tarih)}${x.aciklama ? " · " + esc(x.aciklama) : ""}</small></div><b>${TL(x.tutar)}</b>${yazabilir() ? `<button class="ikon" onclick="avansSil(${x.id})">🗑️</button>` : ""}</div>`).join("") || '<div class="soluk">Bu ay avans yok.</div>'}</div>`;
}
async function avansForm() {
  const per = (await DB.liste("personel", { sira: "ad" })).filter(p => p.aktif);
  if (!per.length) return toast("Önce çalışan ekleyin");
  form("Avans ver", [
    { k: "personel_id", etiket: "Çalışan", tip: "secim", secenek: per.map(p => [p.id, p.ad]) },
    { k: "tutar", etiket: "Tutar (₺)", tip: "number", zorunlu: true },
    { k: "tarih", etiket: "Tarih", tip: "date", vars: bugun(), zorunlu: true, ek: true },
    { k: "aciklama", etiket: "Açıklama", ek: true }
  ], null, async v => {
    v.personel_id = Number(v.personel_id);
    const a = await DB.ekle("avanslar", v), p = per.find(x => x.id == v.personel_id);
    await DB.ekle("giderler", { tarih: v.tarih, kategori: "Avans", aciklama: p.ad + " avans", tutar: v.tutar, odeme_sekli: "Nakit", kaynak: "avans", kaynak_id: a.id });
  });
}
async function avansSil(id) {
  if (!confirm("Avans silinsin mi?")) return;
  try {
    for (const g of await DB.liste("giderler", { esit: { kaynak: "avans", kaynak_id: id } })) await DB.sil("giderler", g.id);
    await DB.sil("avanslar", id); toast("Silindi"); ciz();
  } catch (e) { hata(e); }
}

function mesaiUcreti(p) {
  if (Number(p.mesai_ucreti) > 0) return { u: Number(p.mesai_ucreti), f: `Mesai saat ücreti = ${TL(p.mesai_ucreti)} (elle girildi)` };
  if (p.tip === "aylik") { const s = Number(p.aylik_maas) / 225, u = Math.round(s * 1.5 * 100) / 100; return { u, f: `Normal saat ücreti = ${TL(p.aylik_maas)} ÷ 225 = ${TL(s)}<br>Mesai saat ücreti = ${TL(s)} × 1,5 = ${TL(u)}` }; }
  const u = Math.round(Number(p.saatlik_ucret) * 1.5 * 100) / 100; return { u, f: `Mesai saat ücreti = ${TL(p.saatlik_ucret)} × 1,5 = ${TL(u)}` };
}
function maasHesap(p, pua, avans) {
  const av = topla(avans, "tutar");
  const ms = topla(pua, "mesai"), mu = mesaiUcreti(p), mt = yuvarla(ms * mu.u);
  const mf = ms ? `<br>${mu.f}<br>Mesai = ${sayi(ms)} saat × ${TL(mu.u)} = ${TL(mt)}` : "";
  const mesaiNot = ms ? ` · Mesai ${sayi(ms)} sa (${TL(mt)})` : "";
  const say = d => pua.filter(x => x.durum === d).length;
  if (p.tip === "aylik") {
    const maas = Number(p.aylik_maas), gunluk = maas / 30, gelmedi = say("gelmedi");
    const kesinti = yuvarla(gelmedi * gunluk), hakedis = maas - kesinti + mt;
    return { hakedis, kesinti, mesai: mt, mesaiSaat: ms, avans: av, odenecek: hakedis - av,
      formul: `Günlük ücret = ${TL(maas)} ÷ 30 = ${TL(gunluk)}<br>Kesinti = ${gelmedi} gün × ${TL(gunluk)} = ${TL(kesinti)}${mf}<br>Hakediş = ${TL(maas)} − ${TL(kesinti)}${ms ? " + " + TL(mt) : ""} = ${TL(hakedis)}<br>Ödenecek = ${TL(hakedis)} − ${TL(av)} (avans) = <b>${TL(hakedis - av)}</b>`,
      not: `Çalıştı ${say("calisti")} · Hafta tatili ${say("hafta_tatili")} · Yıllık izin ${say("izinli")} · Raporlu ${say("raporlu")} · Gelmedi ${gelmedi}${mesaiNot}` };
  }
  const saat = topla(pua, "saat"), ucret = Number(p.saatlik_ucret), normal = yuvarla(saat * ucret), hakedis = normal + mt;
  return { hakedis, kesinti: 0, mesai: mt, mesaiSaat: ms, avans: av, odenecek: hakedis - av,
    formul: `Normal = ${sayi(saat)} saat × ${TL(ucret)} = ${TL(normal)}${mf}<br>Hakediş = ${TL(normal)}${ms ? " + " + TL(mt) : ""} = ${TL(hakedis)}<br>Ödenecek = ${TL(hakedis)} − ${TL(av)} (avans) = <b>${TL(hakedis - av)}</b>`,
    not: `${pua.filter(x => Number(x.saat) > 0).length} gün · ${sayi(saat)} saat${mesaiNot}` };
}
async function pAySonu() {
  const [b, s] = ayAraligi(S.ay);
  const [per, pua, av, od] = await Promise.all([DB.liste("personel", { sira: "ad" }), DB.liste("puantaj", { kol: "tarih", bas: b, son: s, sira: "tarih" }), DB.liste("avanslar", { kol: "tarih", bas: b, son: s }), DB.liste("maas_odemeleri", { esit: { donem: S.ay } })]);
  const liste = per.filter(p => p.aktif || pua.some(x => x.personel_id == p.id) || av.some(x => x.personel_id == p.id) || od.some(x => x.personel_id == p.id));
  window._aySonu = {};
  let toplam = 0;
  const kartlar = liste.map(p => {
    const h = maasHesap(p, pua.filter(x => x.personel_id == p.id), av.filter(x => x.personel_id == p.id));
    const o = od.find(x => x.personel_id == p.id);
    window._aySonu[p.id] = { p, h, o, pua: pua.filter(x => x.personel_id == p.id), av: av.filter(x => x.personel_id == p.id) };
    toplam += o ? Number(o.odenen) : h.odenecek;
    return `<div class="kart"><div class="satir" style="margin:0"><b style="flex:1">${esc(p.ad)} <span class="etiket">${p.tip === "aylik" ? "Aylık" : "Part-time"}</span></b><button class="btn ikincil kucuk" onclick="puantajDetay(${p.id})">Puantaj</button><button class="btn ikincil kucuk" onclick="maasPdf(${p.id})">📄 PDF</button></div>
    <div class="soluk">${h.not}</div><div class="satir" style="margin:8px 0 0"><span>Ödenecek</span><span class="bos"></span><b style="font-size:18px">${TL(h.odenecek)}</b></div>${detay(h.formul)}
    ${o ? `<div class="satir" style="margin:0"><span class="arti">✓ Ödendi ${TL(o.odenen)} (${tarihTR(o.odeme_tarihi)})</span><span class="bos"></span>${yazabilir() ? `<button class="btn ikincil kucuk" onclick="maasOdemeGeriAl(${o.id})">Geri al</button>` : ""}</div>`
        : (yazabilir() ? `<button class="btn" onclick="maasOde(${p.id})">Ödendi olarak işle</button>` : '<span class="soluk">Henüz ödenmedi</span>')}</div>`;
  }).join("");
  return `<div class="satir">${ayCubugu()}<span class="bos"></span>${liste.length ? '<button class="btn ikincil kucuk" onclick="maasPdfHepsi()">📄 Herkesin PDF\'i</button>' : ""}</div>
  ${liste.length ? `<div class="ozet" style="margin-bottom:12px"><small>${ayAdi(S.ay)} toplam maaş</small><b>${TL(toplam)}</b></div>` : ""}
  ${kartlar || '<div class="kart soluk">Çalışan yok.</div>'}${avansListesi(av.slice().sort((a, b) => b.tarih.localeCompare(a.tarih)), per)}`;
}
async function maasOde(id) {
  const { p, h } = window._aySonu[id];
  if (!confirm(`${p.ad} için ${TL(h.odenecek)} ödendi olarak işlensin mi?`)) return;
  try {
    const o = await DB.ekle("maas_odemeleri", { personel_id: id, donem: S.ay, hakedis: h.hakedis, kesinti: h.kesinti, mesai: h.mesai, avans: h.avans, odenen: h.odenecek, odeme_tarihi: bugun() });
    if (h.odenecek > 0) await DB.ekle("giderler", { tarih: bugun(), kategori: "Maaş", aciklama: `${p.ad} – ${ayAdi(S.ay)} maaşı`, tutar: h.odenecek, odeme_sekli: "Havale / EFT", kaynak: "maas", kaynak_id: o.id });
    toast("Maaş ödemesi işlendi"); ciz();
  } catch (e) { hata(e); }
}
async function maasOdemeGeriAl(id) {
  if (!confirm("Ödeme kaydı geri alınsın mı? (Gider kaydı da silinir)")) return;
  try {
    for (const g of await DB.liste("giderler", { esit: { kaynak: "maas", kaynak_id: id } })) await DB.sil("giderler", g.id);
    await DB.sil("maas_odemeleri", id); toast("Geri alındı"); ciz();
  } catch (e) { hata(e); }
}
async function puantajDetay(id) {
  const [b, s] = ayAraligi(S.ay), p = window._aySonu[id].p;
  const r = await DB.liste("puantaj", { kol: "tarih", bas: b, son: s, sira: "tarih", esit: { personel_id: id } });
  pencere(`<h2>${esc(p.ad)} – ${ayAdi(S.ay)}</h2>
  ${r.map(x => `<div class="pkart"><div class="ad">${tarihTR(x.tarih)}<small>${DURUM[x.durum]}${x.giris ? ` · ${x.giris.slice(0, 5)}–${(x.cikis || "").slice(0, 5)}` : ""}</small></div>${Number(x.saat) ? `<span>${sayi(x.saat)} sa</span>` : ""}${Number(x.mesai) ? `<b class="arti">+${sayi(x.mesai)} sa mesai</b>` : ""}</div>`).join("") || '<div class="soluk">Kayıt yok</div>'}
  <div class="satir" style="margin-top:8px"><span class="soluk">Toplam mesai</span><span class="bos"></span><b>${sayi(topla(r, "mesai"))} saat</b></div>
  <div class="butonlar"><button class="btn" onclick="kapat()">Kapat</button></div>`);
}

/* ---------- Vardiya planı ---------- */
function haftaBasi(t) { const d = new Date(t + "T12:00:00"); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
function gunEkle(t, k) { const d = new Date(t + "T12:00:00"); d.setDate(d.getDate() + k); return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
const GUNLER = ["Pazartesi","Salı","Çarşamba","Perşembe","Cuma","Cumartesi","Pazar"];
async function pVardiya() {
  S.vHafta = S.vHafta || haftaBasi(bugun());
  const son = gunEkle(S.vHafta, 6);
  const [per, v] = await Promise.all([DB.liste("personel", { sira: "ad" }), DB.liste("vardiyalar", { kol: "tarih", bas: S.vHafta, son, sira: "baslangic" })]);
  const ad = id => (per.find(p => p.id == id) || {}).ad || "?";
  const saatTop = {}; v.forEach(x => saatTop[x.personel_id] = (saatTop[x.personel_id] || 0) + saatHesapla(x.baslangic.slice(0, 5), x.bitis.slice(0, 5)));
  const gunler = GUNLER.map((g, i) => { const t = gunEkle(S.vHafta, i), l = v.filter(x => x.tarih === t);
    return `<div class="kart" style="${t === bugun() ? "border-color:var(--y)" : ""}"><div class="satir" style="margin:0 0 6px"><b style="flex:1">${g} <span class="soluk">${tarihTR(t)}</span></b>${yazabilir() ? `<button class="btn ikincil kucuk" onclick="vardiyaForm(null,'${t}')">+</button>` : ""}</div>
    ${l.map(x => `<div class="bar"><span style="width:auto;flex:1;color:var(--yazi)">${esc(ad(x.personel_id))}${x.notlar ? ` <span class="soluk">· ${esc(x.notlar)}</span>` : ""}</span><span class="deger">${x.baslangic.slice(0, 5)} – ${x.bitis.slice(0, 5)}</span>${yazabilir() ? `<button class="ikon" onclick="vardiyaForm(${ref(x)})">✏️</button>` : ""}</div>`).join("") || '<div class="soluk">Vardiya yok</div>'}</div>`; }).join("");
  window._vMetin = `☕ Nilues vardiya planı (${tarihTR(S.vHafta)} – ${tarihTR(son)})\n` + GUNLER.map((g, i) => { const t = gunEkle(S.vHafta, i), l = v.filter(x => x.tarih === t); return `\n${g} ${tarihTR(t).slice(0, 5)}\n` + (l.map(x => `• ${ad(x.personel_id)} ${x.baslangic.slice(0, 5)}-${x.bitis.slice(0, 5)}`).join("\n") || "• —"); }).join("\n");
  return `<div class="satir"><button class="btn ikincil kucuk" onclick="S.vHafta=gunEkle(S.vHafta,-7);ciz()">‹</button><b style="text-align:center">${tarihTR(S.vHafta)} – ${tarihTR(son)}</b><button class="btn ikincil kucuk" onclick="S.vHafta=gunEkle(S.vHafta,7);ciz()">›</button><span class="bos"></span>
  <button class="btn ikincil kucuk" onclick="vardiyaMetin()">📋 WhatsApp metni</button>${yazabilir() ? '<button class="btn ikincil kucuk" onclick="vardiyaKopyala()">Geçen haftayı kopyala</button>' : ""}</div>
  ${gunler}
  <div class="kart"><h3>Haftalık toplam saat</h3>${Object.keys(saatTop).length ? Object.entries(saatTop).map(([id, s]) => `<div class="bar"><span>${esc(ad(id))}</span><span class="deger">${sayi(s)} saat</span></div>`).join("") : '<div class="soluk">—</div>'}</div>`;
}
async function vardiyaForm(x, tarih) {
  const per = (await DB.liste("personel", { sira: "ad" })).filter(p => p.aktif || (x && p.id == x.personel_id));
  if (!per.length) return toast("Önce çalışan ekleyin");
  form(x ? "Vardiyayı düzenle" : "Yeni vardiya", [
    { k: "personel_id", etiket: "Çalışan", tip: "secim", secenek: per.map(p => [p.id, p.ad]) },
    { k: "tarih", etiket: "Tarih", tip: "date", vars: tarih || bugun(), zorunlu: true },
    { k: "baslangic", etiket: "Başlangıç", tip: "time", vars: "08:00", zorunlu: true },
    { k: "bitis", etiket: "Bitiş", tip: "time", vars: "16:00", zorunlu: true },
    { k: "notlar", etiket: "Not (ör. açılış, kapanış)", ek: true }
  ], x ? { ...x, baslangic: x.baslangic.slice(0, 5), bitis: x.bitis.slice(0, 5) } : null, v => { v.personel_id = Number(v.personel_id); return x ? DB.guncelle("vardiyalar", x.id, v) : DB.ekle("vardiyalar", v); }, x && (() => DB.sil("vardiyalar", x.id)));
}
async function vardiyaKopyala() {
  try {
    const onceki = gunEkle(S.vHafta, -7);
    const [eski, simdi] = await Promise.all([DB.liste("vardiyalar", { kol: "tarih", bas: onceki, son: gunEkle(onceki, 6) }), DB.liste("vardiyalar", { kol: "tarih", bas: S.vHafta, son: gunEkle(S.vHafta, 6) })]);
    if (!eski.length) return toast("Geçen hafta vardiya yok");
    if (!confirm(`Geçen haftanın ${eski.length} vardiyası bu haftaya kopyalansın mı?`)) return;
    let n = 0;
    for (const x of eski) { const t = gunEkle(x.tarih, 7); if (simdi.some(y => y.personel_id == x.personel_id && y.tarih === t && y.baslangic === x.baslangic)) continue;
      await DB.ekle("vardiyalar", { personel_id: x.personel_id, tarih: t, baslangic: x.baslangic, bitis: x.bitis, notlar: x.notlar }); n++; }
    toast(n + " vardiya kopyalandı"); ciz();
  } catch (e) { hata(e); }
}
async function vardiyaMetin() {
  try { await navigator.clipboard.writeText(window._vMetin); toast("Kopyalandı – WhatsApp'a yapıştırın"); }
  catch { pencere(`<h2>Vardiya metni</h2><textarea style="width:100%;height:300px">${esc(window._vMetin)}</textarea><div class="butonlar"><button class="btn" onclick="kapat()">Kapat</button></div>`); }
}

/* ---------- Puantaj tabloları ---------- */
const KISA = { calisti: "✓", hafta_tatili: "H", izinli: "İ", raporlu: "R", gelmedi: "✗" };
const GUN_KISA = ["Pz","Pt","Sa","Ça","Pe","Cu","Ct"];
async function pPuantaj() {
  S.ptMod = S.ptMod || "aylik"; S.ptGun = S.ptGun || bugun();
  const ust = `<div class="alt">${[["gunluk", "Günlük"], ["aylik", "Aylık"]].map(([k, l]) => `<button class="${S.ptMod === k ? "aktif" : ""}" onclick="S.ptMod='${k}';ciz()">${l}</button>`).join("")}</div>`;
  return ust + await (S.ptMod === "gunluk" ? ptGunluk : ptAylik)();
}
async function ptGunluk() {
  const t = S.ptGun, d = new Date(t + "T12:00:00");
  const [per, pua] = await Promise.all([DB.liste("personel", { sira: "ad" }), DB.liste("puantaj", { esit: { tarih: t } })]);
  const liste = per.filter(p => p.aktif || pua.some(x => x.personel_id == p.id));
  const sat = liste.map(p => { const k = pua.find(x => x.personel_id == p.id);
    const durum = !k ? '<span class="soluk">—</span>' : `<span class="durum ${k.durum}">${DURUM[k.durum]}</span>`;
    return `<tr><td><b>${esc(p.ad)}</b><div class="soluk">${p.tip === "aylik" ? "Aylık" : "Part-time"}</div></td><td>${durum}</td><td>${k && k.giris ? k.giris.slice(0, 5) + "–" + (k.cikis || "").slice(0, 5) : ""}</td><td class="s">${k && Number(k.saat) ? sayi(k.saat) : ""}</td><td class="s">${k && Number(k.mesai) ? "+" + sayi(k.mesai) : ""}</td></tr>`; }).join("");
  return `<div class="satir"><button class="btn ikincil kucuk" onclick="S.ptGun=gunEkle(S.ptGun,-1);ciz()">‹</button><b style="flex:1;text-align:center">${tarihTR(t)} ${GUN_ADI[d.getDay()]}</b><button class="btn ikincil kucuk" onclick="S.ptGun=gunEkle(S.ptGun,1);ciz()">›</button></div>
  <div class="kart tablo"><table class="pt-gun"><tr><th>Personel</th><th>Durum</th><th>Saat aralığı</th><th class="s">Saat</th><th class="s">Mesai</th></tr>${sat || '<tr><td colspan="5" class="soluk">Çalışan yok</td></tr>'}
  <tr class="toplam"><td>Toplam</td><td>${pua.filter(x => x.durum === "calisti").length} kişi</td><td></td><td class="s">${sayi(topla(pua, "saat"))}</td><td class="s">${sayi(topla(pua, "mesai"))}</td></tr></table></div>
  ${yazabilir() ? `<button class="btn ikincil" onclick="S.gun='${t}';S.sekme='bugun';ciz()">Bu günü düzenle</button>` : ""}`;
}
async function ptVeri(ay = S.ay) {
  const [b, s] = ayAraligi(ay), gs = +s.slice(8);
  const [per, pua] = await Promise.all([DB.liste("personel", { sira: "ad" }), DB.liste("puantaj", { kol: "tarih", bas: b, son: s })]);
  const liste = per.filter(p => p.aktif || pua.some(x => x.personel_id == p.id));
  const gunler = Array.from({ length: gs }, (_, i) => ay + "-" + pad(i + 1));
  const satirlar = liste.map(p => {
    const k = pua.filter(x => x.personel_id == p.id);
    const hucre = gunler.map(t => { const x = k.find(y => y.tarih === t); if (!x) return null;
      return { kod: p.tip === "parttime" && Number(x.saat) ? sayi(x.saat) : KISA[x.durum], durum: x.durum, mesai: Number(x.mesai) || 0 }; });
    return { p, hucre, calisti: k.filter(x => x.durum === "calisti").length, izin: k.filter(x => x.durum === "izinli" || x.durum === "raporlu").length, ht: k.filter(x => x.durum === "hafta_tatili").length, gelmedi: k.filter(x => x.durum === "gelmedi").length, saat: topla(k, "saat"), mesai: topla(k, "mesai") };
  });
  return { gunler, satirlar };
}
async function ptAylik() {
  const { gunler, satirlar } = await ptVeri();
  const bas = gunler.map(t => { const d = new Date(t + "T12:00:00"), tt = tatil(t); return `<th class="g ${d.getDay() === 0 ? "pazar" : ""} ${tt ? "tatil" : ""} ${t === bugun() ? "bugun" : ""}" ${tt ? `title="${esc(tt.ad)}"` : ""}>${d.getDate()}<br><small>${tt ? "🇹🇷" : GUN_KISA[d.getDay()]}</small></th>`; }).join("");
  const tlist = gunler.filter(t => tatil(t)).map(t => `${+t.slice(8)}: ${tatil(t).ad}`);
  const govde = satirlar.map(r => `<tr><td class="ad-hucre">${esc(r.p.ad)}<small>${r.p.tip === "aylik" ? "Aylık" : "Part-time"}</small></td>${r.hucre.map((h, i) => { const pz = (new Date(gunler[i] + "T12:00:00").getDay() === 0 ? "pazar" : "") + (tatil(gunler[i]) ? " tatil" : "");
      return `<td class="g ${pz} ${h ? "d-" + h.durum : ""}">${h ? h.kod : ""}${h && h.mesai ? `<sup>+${sayi(h.mesai)}</sup>` : ""}</td>`; }).join("")}
    <td class="s top">${r.calisti}</td><td class="s top">${r.izin}</td><td class="s top ${r.gelmedi ? "eksi" : ""}">${r.gelmedi}</td><td class="s top">${r.p.tip === "parttime" ? sayi(r.saat) : "—"}</td><td class="s top">${r.mesai ? sayi(r.mesai) : "—"}</td></tr>`).join("");
  return `<div class="satir">${ayCubugu()}<span class="bos"></span><button class="btn ikincil kucuk" onclick="ptExcel()">⬇ Excel</button></div>
  <div class="kart tablo pt-ay-kap"><table class="pt-ay"><tr><th class="ad-hucre">Personel</th>${bas}<th class="s top">Çalıştı</th><th class="s top">İzin/<br>Rapor</th><th class="s top">Gelmedi</th><th class="s top">Saat</th><th class="s top">Mesai</th></tr>${govde || `<tr><td class="soluk" colspan="${gunler.length + 6}">Çalışan yok</td></tr>`}</table></div>
  ${tlist.length ? `<div class="kart uyari" style="margin-bottom:8px">🇹🇷 Resmi tatiller: ${tlist.map(esc).join(" · ")}</div>` : ""}
  <div class="soluk" style="margin-bottom:12px">✓ çalıştı · H hafta tatili · İ yıllık izin · R raporlu · ✗ gelmedi · Part-time'da sayı = çalışılan saat · <sup>+2</sup> = fazla mesai saati. Tablo yana kayar.</div>
  <div class="kart"><h3>${ayAdi(S.ay)} özeti</h3>${satirlar.map(r => `<div class="pkart"><div class="ad">${esc(r.p.ad)}<small>Çalıştı ${r.calisti} gün · Hafta tatili ${r.ht} · İzin/rapor ${r.izin} · <span class="${r.gelmedi ? "eksi" : ""}">Gelmedi ${r.gelmedi}</span></small></div><div style="text-align:right">${r.p.tip === "parttime" ? `<b>${sayi(r.saat)} sa</b><br>` : ""}<small class="soluk">Mesai ${sayi(r.mesai)} sa</small></div></div>`).join("") || '<div class="soluk">—</div>'}</div>`;
}
async function ptExcel() {
  try {
    const { gunler, satirlar } = await ptVeri();
    const q = v => `"${String(v).replace(/"/g, '""')}"`;
    const satir = [["Personel", "Tip", ...gunler.map(t => tarihTR(t).slice(0, 5)), "Çalıştı (gün)", "İzin/Rapor", "Gelmedi", "Saat", "Mesai (saat)"]];
    satirlar.forEach(r => satir.push([r.p.ad, r.p.tip === "aylik" ? "Aylık" : "Part-time", ...r.hucre.map(h => h ? h.kod + (h.mesai ? ` +${sayi(h.mesai)}` : "") : ""), r.calisti, r.izin, r.gelmedi, sayi(r.saat), sayi(r.mesai)]));
    const csv = "﻿" + satir.map(l => l.map(q).join(";")).join("\r\n");
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    a.download = `Nilues_puantaj_${S.ay}.csv`; document.body.appendChild(a); a.click(); a.remove();
    toast("Puantaj indirildi");
  } catch (e) { hata(e); }
}

/* ---------- Resmi tatiller ---------- */
const SABIT_TATIL = { "01-01": "Yılbaşı", "04-23": "Ulusal Egemenlik ve Çocuk Bayramı", "05-01": "Emek ve Dayanışma Günü", "05-19": "Atatürk'ü Anma, Gençlik ve Spor Bayramı", "07-15": "Demokrasi ve Milli Birlik Günü", "08-30": "Zafer Bayramı", "10-28": ["Cumhuriyet Bayramı arifesi (13.00'ten sonra)", 1], "10-29": "Cumhuriyet Bayramı" };
const DINI_TATIL = {
  "2026-03-19": ["Ramazan Bayramı arifesi (13.00'ten sonra)", 1], "2026-03-20": ["Ramazan Bayramı 1. gün"], "2026-03-21": ["Ramazan Bayramı 2. gün"], "2026-03-22": ["Ramazan Bayramı 3. gün"],
  "2026-05-26": ["Kurban Bayramı arifesi (13.00'ten sonra)", 1], "2026-05-27": ["Kurban Bayramı 1. gün"], "2026-05-28": ["Kurban Bayramı 2. gün"], "2026-05-29": ["Kurban Bayramı 3. gün"], "2026-05-30": ["Kurban Bayramı 4. gün"],
  "2027-03-08": ["Ramazan Bayramı arifesi (13.00'ten sonra)", 1], "2027-03-09": ["Ramazan Bayramı 1. gün"], "2027-03-10": ["Ramazan Bayramı 2. gün"], "2027-03-11": ["Ramazan Bayramı 3. gün"],
  "2027-05-15": ["Kurban Bayramı arifesi (13.00'ten sonra)", 1], "2027-05-16": ["Kurban Bayramı 1. gün"], "2027-05-17": ["Kurban Bayramı 2. gün"], "2027-05-18": ["Kurban Bayramı 3. gün"], "2027-05-19": ["Kurban Bayramı 4. gün"]
};
function tatil(t) {
  const e = (S.ekTatil || []).find(x => x.tarih === t); if (e) return { ad: e.ad, yarim: !!e.yarim, ek: e };
  const d = DINI_TATIL[t]; if (d) return { ad: d[0], yarim: !!d[1] };
  const f = SABIT_TATIL[t.slice(5)]; if (f) return Array.isArray(f) ? { ad: f[0], yarim: true } : { ad: f, yarim: false };
  return null;
}
function yilTatilleri(y) {
  const l = [];
  for (let d = new Date(y, 0, 1, 12); d.getFullYear() === y; d.setDate(d.getDate() + 1)) { const t = d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()), x = tatil(t); if (x) l.push({ tarih: t, ...x }); }
  return l;
}
function tatilForm() {
  form("Tatil günü ekle", [
    { k: "tarih", etiket: "Tarih", tip: "date", zorunlu: true },
    { k: "ad", etiket: "Adı (ör. Ramazan Bayramı 1. gün)", zorunlu: true },
    { k: "yarim", etiket: "Süre", tip: "secim", secenek: [["false", "Tam gün"], ["true", "Yarım gün (13.00'ten sonra)"]], bool: true }
  ], null, async v => { await DB.upsert("tatiller", v, ["tarih"]); S.ekTatil = null; });
}
async function tatilSil(id) { if (!confirm("Tatil günü silinsin mi?")) return; try { await DB.sil("tatiller", id); S.ekTatil = null; toast("Silindi"); ciz(); } catch (e) { hata(e); } }

/* ---------- Yıllık izin ---------- */
function izinHak(n, p) { if (Number(p.izin_gun) > 0) return Number(p.izin_gun); return n <= 5 ? 14 : n < 15 ? 20 : 26; }
function izinDurum(p, kullanilan) {
  if (!p.giris_tarihi) return null;
  const g = new Date(p.giris_tarihi + "T12:00:00"), now = new Date(bugun() + "T12:00:00");
  let ay = (now.getFullYear() - g.getFullYear()) * 12 + now.getMonth() - g.getMonth(); if (now.getDate() < g.getDate()) ay--;
  ay = Math.max(0, ay); const yil = Math.floor(ay / 12);
  const detayL = []; let hak = 0; for (let n = 1; n <= yil; n++) { const h = izinHak(n, p); hak += h; detayL.push(`${n}. yıl ${h}`); }
  const devir = Number(p.izin_devir) || 0; hak += devir;
  const sn = new Date(g); sn.setFullYear(g.getFullYear() + yil + 1);
  return { yil, ay: ay % 12, hak, devir, kul: kullanilan, kalan: hak - kullanilan, sonraki: sn.getFullYear() + "-" + pad(sn.getMonth() + 1) + "-" + pad(sn.getDate()), sonrakiHak: izinHak(yil + 1, p), detayL };
}
async function pIzin() {
  S.tYil = S.tYil || new Date().getFullYear();
  const [per, iz] = await Promise.all([DB.liste("personel", { sira: "ad" }), DB.liste("puantaj", { esit: { durum: "izinli" } })]);
  const kart = per.filter(p => p.aktif).map(p => {
    const kul = iz.filter(x => x.personel_id == p.id).length, d = izinDurum(p, kul);
    if (!d) return `<div class="pkart" ${tikla(yazabilir(), `personelForm(${ref(p)})`)}><div class="ad">${esc(p.ad)}<small class="eksi">İşe giriş tarihi girilmemiş${yazabilir() ? " – dokunup ekleyin" : ""}</small></div><span class="soluk">Kullanılan ${kul} gün</span></div>`;
    return `<div class="pkart" style="flex-wrap:wrap"><div class="ad">${esc(p.ad)}<small>Kıdem ${d.yil} yıl ${d.ay} ay · Hak ${d.hak} · Kullanılan ${d.kul}</small><small>${d.yil < 1 ? `1 yılı ${tarihTR(d.sonraki)}'de dolduruyor → ${d.sonrakiHak} gün hak kazanacak` : `Sonraki hak: ${tarihTR(d.sonraki)} (+${d.sonrakiHak} gün)`}</small></div>
      <div style="text-align:right"><small class="soluk">Kalan</small><br><b style="font-size:18px" class="${d.kalan < 0 ? "eksi" : "arti"}">${d.kalan} gün</b></div>
      <div style="flex-basis:100%">${detay(`Hak edilen = ${d.detayL.length ? d.detayL.join(" + ") : "0 (henüz 1 yıl dolmadı)"}${d.devir ? ` + ${d.devir} (devreden)` : ""} = ${d.hak} gün<br>Kullanılan = puantajdaki "Yıllık izin" günleri = ${d.kul} gün<br>Kalan = ${d.hak} − ${d.kul} = <b>${d.kalan} gün</b>`)}</div></div>`;
  }).join("");
  const tl = yilTatilleri(S.tYil), dini = tl.some(x => /Bayramı [1-4]\. gün/.test(x.ad) && (DINI_TATIL[x.tarih] || x.ek));
  return `<div class="kart"><h3>Yıllık izin</h3>${kart || '<div class="soluk">Çalışan yok.</div>'}
  <div class="soluk" style="margin-top:8px">Kanuni süre: 1–5 yıl 14 gün, 5–15 yıl 20 gün, 15 yıl ve üzeri 26 gün. Puantajda sadece "Yıllık izin" işaretlenen günler izinden düşülür; hafta tatili düşülmez. Kişiye özel süre ve devreden izin, çalışan kartında "Daha fazla" altından girilir.</div></div>
  <div class="kart"><div class="satir" style="margin:0 0 6px"><button class="btn ikincil kucuk" onclick="S.tYil--;ciz()">‹</button><h3 style="margin:0;flex:1;text-align:center">${S.tYil} resmi tatilleri</h3><button class="btn ikincil kucuk" onclick="S.tYil++;ciz()">›</button></div>
  ${dini ? "" : '<div class="kart uyari" style="margin:6px 0">Bu yılın Ramazan ve Kurban Bayramı tarihleri programda yok. Diyanet takvimine göre "+ Tatil ekle" ile girin.</div>'}
  ${tl.map(x => { const d = new Date(x.tarih + "T12:00:00"); return `<div class="pkart"><div class="ad">${esc(x.ad)}<small>${tarihTR(x.tarih)} ${GUN_ADI[d.getDay()]}${x.yarim ? " · yarım gün" : ""}${x.ek ? " · elle eklendi" : ""}</small></div>${x.ek && yazabilir() ? `<button class="ikon" onclick="tatilSil(${x.ek.id})">🗑️</button>` : ""}</div>`; }).join("")}
  ${yazabilir() ? '<button class="btn ikincil kucuk" style="margin-top:8px" onclick="tatilForm()">+ Tatil ekle</button>' : ""}
  <div class="soluk" style="margin-top:8px">Tatiller puantajda ve takvimde işaretlenir; tatilde çalışana ek ücret hesaplanmaz.</div></div>`;
}

/* ---------- Personel belgeleri ---------- */
const BELGE_TUR = ["İş sözleşmesi","Kimlik fotokopisi","Sağlık raporu","İkametgah","Diploma / Sertifika","SGK giriş bildirgesi","Diğer"];
function sureYazi(t) { if (!t) return ""; const f = gunFarki(t); return f < 0 ? `<span class="eksi">Süresi doldu (${tarihTR(t)})</span>` : f <= 30 ? `<span style="color:var(--a)">${f} gün içinde doluyor</span>` : `<span class="soluk">Geçerli: ${tarihTR(t)}</span>`; }
async function belgeler(pid) {
  try {
    const [p] = (await DB.liste("personel")).filter(x => x.id == pid);
    const r = await DB.liste("personel_belgeleri", { esit: { personel_id: pid }, sira: "yukleme_tarihi", artan: false });
    pencere(`<h2>${esc(p.ad)} – Belgeler</h2>
    ${r.map(b => `<div class="pkart"><div class="ad">${esc(b.tur)}<small>${esc(b.dosya_adi)} · ${tarihTR(b.yukleme_tarihi)}</small>${b.gecerlilik_tarihi ? `<small>${sureYazi(b.gecerlilik_tarihi)}</small>` : ""}</div><button class="btn ikincil kucuk" onclick="belgeAc(${ref(b)})">Aç</button>${yazabilir() ? `<button class="ikon" onclick="belgeSil(${ref(b)})">🗑️</button>` : ""}</div>`).join("") || '<div class="soluk">Belge yok.</div>'}
    ${yazabilir() ? `<form id="bf" style="margin-top:14px;border-top:1px solid var(--cizgi);padding-top:12px"><div class="alan"><label>Belge türü</label><select name="tur">${BELGE_TUR.map(t => `<option>${t}</option>`).join("")}</select></div>
    <div class="alan"><label>Geçerlilik bitiş tarihi (sağlık raporu vb. – isteğe bağlı)</label><input type="date" name="gec"></div>
    <div class="alan"><label>Dosya (PDF veya fotoğraf)</label><input type="file" name="dosya" accept="image/*,.pdf" required></div>
    <div class="butonlar"><button type="button" class="btn ikincil" onclick="kapat()">Kapat</button><button class="btn" id="bf-btn">Yükle</button></div></form>` : '<div class="butonlar"><button class="btn" onclick="kapat()">Kapat</button></div>'}`);
    if (yazabilir()) $("#bf").onsubmit = async e => {
      e.preventDefault(); const f = new FormData(e.target), dosya = f.get("dosya");
      if (!dosya || !dosya.size) return toast("Dosya seçin");
      if (dosya.size > (DB.mod === "demo" ? 1.5e6 : 10e6)) return toast(DB.mod === "demo" ? "Demo modunda en fazla 1,5 MB" : "Dosya en fazla 10 MB olabilir");
      $("#bf-btn").disabled = true; $("#bf-btn").textContent = "Yükleniyor…";
      try {
        const yol = `p${pid}/${Date.now()}_${dosya.name.normalize("NFD").replace(/[^\w.\-]/g, "_")}`;
        await DB.dosyaYukle(yol, dosya);
        await DB.ekle("personel_belgeleri", { personel_id: pid, tur: f.get("tur"), dosya_adi: dosya.name, dosya_yolu: yol, yukleme_tarihi: bugun(), gecerlilik_tarihi: f.get("gec") || null });
        toast("Belge yüklendi"); belgeler(pid);
      } catch (er) { hata(er); $("#bf-btn").disabled = false; $("#bf-btn").textContent = "Yükle"; }
    };
  } catch (e) { hata(e); }
}
async function belgeAc(b) { const w = window.open("", "_blank"); try { const u = await DB.dosyaUrl(b.dosya_yolu); if (w) w.location = u; else location.href = u; } catch (e) { if (w) w.close(); hata(e); } }
async function belgeSil(b) {
  if (!confirm(b.tur + " silinsin mi?")) return;
  try { await DB.dosyaSil(b.dosya_yolu); await DB.sil("personel_belgeleri", b.id); toast("Silindi"); belgeler(b.personel_id); } catch (e) { hata(e); }
}

/* ---------- Personelin kendi ekranı ---------- */
async function benimGorunum() {
  const pid = Yetki.profil.personel_id;
  if (!pid) return `<div class="kart soluk">Hesabınız bir personel kaydına bağlı değil. Müdürünüze bildirin.</div>`;
  const [b, s] = ayAraligi(S.ay), hb = haftaBasi(bugun());
  const [perL, pua, av, od, vard, iz] = await Promise.all([DB.liste("personel", { esit: { id: pid } }), DB.liste("puantaj", { kol: "tarih", bas: b, son: s, sira: "tarih", esit: { personel_id: pid } }),
    DB.liste("avanslar", { kol: "tarih", bas: b, son: s, esit: { personel_id: pid } }), DB.liste("maas_odemeleri", { esit: { donem: S.ay, personel_id: pid } }),
    DB.liste("vardiyalar", { kol: "tarih", bas: hb, son: gunEkle(hb, 13), sira: "tarih", esit: { personel_id: pid } }), DB.liste("puantaj", { esit: { personel_id: pid, durum: "izinli" } })]);
  const p = perL[0]; if (!p) return `<div class="kart soluk">Personel kaydı bulunamadı.</div>`;
  const h = maasHesap(p, pua, av), o = od[0], id = izinDurum(p, iz.length);
  window._aySonu = { [p.id]: { p, h, o, pua, av } };
  const vl = vard.filter(v => v.tarih >= bugun());
  return `<div class="gunbas" style="justify-content:center"><div><b>Merhaba, ${esc(p.ad.split(" ")[0])}</b><small>${p.tip === "aylik" ? "Aylık maaşlı" : "Part-time"}</small></div></div>
  <div class="kart"><h3>📅 Vardiyalarım</h3>${vl.map(v => { const d = new Date(v.tarih + "T12:00:00"); return `<div class="pkart"><div class="ad">${v.tarih === bugun() ? "Bugün" : GUN_ADI[d.getDay()]}<small>${tarihTR(v.tarih)}${v.notlar ? " · " + esc(v.notlar) : ""}</small></div><b>${v.baslangic.slice(0, 5)} – ${v.bitis.slice(0, 5)}</b></div>`; }).join("") || '<div class="soluk">Planlanmış vardiya yok.</div>'}</div>
  <div class="satir">${ayCubugu()}</div>
  <div class="kart"><h3>💰 ${ayAdi(S.ay)} maaşım</h3><div class="soluk">${h.not}</div>
  <div class="satir" style="margin:8px 0 0"><span>${o ? "Ödenen" : "Ödenecek"}</span><span class="bos"></span><b style="font-size:20px" class="arti">${TL(o ? o.odenen : h.odenecek)}</b></div>${o ? `<div class="soluk">Ödeme tarihi ${tarihTR(o.odeme_tarihi)}</div>` : ""}
  ${detay(h.formul)}<button class="btn ikincil kucuk" onclick="maasPdf(${p.id})">📄 PDF dökümü</button></div>
  <div class="kart"><h3>🗓 Puantajım</h3>${pua.map(x => `<div class="pkart"><div class="ad">${tarihTR(x.tarih)} ${GUN_ADI[new Date(x.tarih + "T12:00:00").getDay()]}<small>${DURUM[x.durum]}${x.giris ? ` · ${x.giris.slice(0, 5)}–${(x.cikis || "").slice(0, 5)}` : ""}${tatil(x.tarih) ? " · 🇹🇷 " + esc(tatil(x.tarih).ad) : ""}</small></div>${Number(x.saat) ? `<span>${sayi(x.saat)} sa</span>` : ""}${Number(x.mesai) ? `<b class="arti">+${sayi(x.mesai)} sa</b>` : ""}</div>`).join("") || '<div class="soluk">Bu ay kayıt yok.</div>'}</div>
  ${id ? `<div class="kart"><h3>🌴 Yıllık iznim</h3><div class="satir" style="margin:0"><span class="soluk">Hak ${id.hak} · Kullanılan ${id.kul}</span><span class="bos"></span><b class="${id.kalan < 0 ? "eksi" : "arti"}" style="font-size:18px">${id.kalan} gün kaldı</b></div><div class="soluk">${id.yil < 1 ? `${tarihTR(id.sonraki)} tarihinde ${id.sonrakiHak} gün izne hak kazanacaksınız.` : `Sonraki hak: ${tarihTR(id.sonraki)} (+${id.sonrakiHak} gün)`}</div></div>` : ""}`;
}

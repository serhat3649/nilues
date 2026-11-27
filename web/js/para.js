/* =====================================================
   NILUES – Para: satışlar, giderler, tedarikçiler, ödeme takvimi
   ===================================================== */
"use strict";

// Para bölümü: Satışlar · Giderler · Ödemeler · Tedarikçiler
async function paraGorunum() {
  const f = { satis: satisGorunum, gider: giderGorunum, odeme: odemelerGorunum, tedarikci: tedarikciGorunum }[S.paSekme];
  return altMenu("paSekme", [["satis", "Satışlar"], ["gider", "Giderler"], ["odeme", "Ödemeler"], ["tedarikci", "Tedarikçiler"]]) + await f();
}

/* ---------- Satışlar ---------- */
async function satisGorunum() {
  const [b, s] = ayAraligi(S.ay);
  const r = await DB.liste("satislar", { kol: "tarih", bas: b, son: s, sira: "tarih", artan: false });
  const n = topla(r, "nakit"), k = topla(r, "kart");
  return `<div class="satir">${ayCubugu()}<span class="bos"></span>${yazabilir() ? '<button class="btn" onclick="satisForm()">+ Satış</button>' : ""}</div>
  <div class="ozet" style="margin-bottom:12px"><small>${ayAdi(S.ay)} · ${r.length} gün</small><b>${TL(n + k)}</b><div class="soluk">Nakit ${TL(n)} · Kart ${TL(k)}</div></div>
  <div class="kart">${r.map(x => `<div class="pkart" ${tikla(yazabilir(), `satisForm(${ref(x)})`)}><div class="ad">${tarihTR(x.tarih)}<small>Nakit ${TL(x.nakit)} · Kart ${TL(x.kart)}${x.notlar ? " · " + esc(x.notlar) : ""}</small></div><b>${TL(Number(x.nakit) + Number(x.kart))}</b></div>`).join("") || '<div class="soluk">Bu ay satış girilmemiş.</div>'}</div>`;
}
function satisForm(x) {
  form(x ? "Satışı düzenle" : "Günlük satış", [
    { k: "nakit", etiket: "Nakit (₺)", tip: "number", odak: true },
    { k: "kart", etiket: "Kart (₺)", tip: "number" },
    { k: "tarih", etiket: "Tarih", tip: "date", vars: bugun(), zorunlu: true },
    { k: "notlar", etiket: "Not", tip: "metin", ek: true }
  ], x, v => x ? DB.guncelle("satislar", x.id, v) : DB.upsert("satislar", v, ["tarih"]), x && (() => DB.sil("satislar", x.id)));
}

/* ---------- Giderler ---------- */
async function giderGorunum() {
  const [b, s] = ayAraligi(S.ay);
  let [r, ted] = await Promise.all([DB.liste("giderler", { kol: "tarih", bas: b, son: s, sira: "tarih", artan: false }), DB.liste("tedarikciler", { sira: "ad" })]);
  const tAd = id => (ted.find(t => t.id == id) || {}).ad || "";
  if (S.gKat) r = r.filter(x => x.kategori === S.gKat);
  return `<div class="satir">${ayCubugu()}<span class="bos"></span>${yazabilir() ? '<button class="btn" onclick="giderForm()">+ Gider</button>' : ""}</div>
  <div class="satir"><select onchange="S.gKat=this.value;ciz()" style="flex:1"><option value="">Tüm kategoriler</option>${GIDER_KATEGORI.map(k => `<option ${k === S.gKat ? "selected" : ""}>${k}</option>`).join("")}</select></div>
  <div class="ozet" style="margin-bottom:12px"><small>${S.gKat || "Toplam gider"} · ${ayAdi(S.ay)}</small><b>${TL(topla(r, "tutar"))}</b></div>
  <div class="kart">${r.map(x => `<div class="pkart" ${tikla(yazabilir() && !x.kaynak, `giderForm(${ref(x)})`)}><div class="ad">${esc(x.aciklama || x.kategori)}<small>${tarihTR(x.tarih)} · ${esc(x.kategori)}${x.tedarikci_id ? " · " + esc(tAd(x.tedarikci_id)) : ""}${x.odeme_sekli ? " · " + esc(x.odeme_sekli) : ""}${x.kaynak ? ' <span class="etiket oto">otomatik</span>' : ""}</small></div><b>${TL(x.tutar)}</b></div>`).join("") || '<div class="soluk">Kayıt yok.</div>'}</div>
  <div class="soluk">Düzenlemek için satıra dokunun. "Otomatik" kayıtlar Personel ve Ödemeler'den gelir.</div>`;
}
async function giderForm(x, hazir) {
  const [tedT, son] = await Promise.all([DB.liste("tedarikciler", { sira: "ad" }), DB.liste("giderler", { kol: "tarih", bas: gunEkle(bugun(), -120), sira: "tarih", artan: false })]);
  const ted = tedT.filter(t => t.aktif || (x && t.id == x.tedarikci_id));
  form(x ? "Gideri düzenle" : (hazir && hazir.aciklama ? esc(hazir.aciklama) : "Yeni gider"), [
    { k: "tutar", etiket: "Tutar (₺)", tip: "number", zorunlu: true, odak: true },
    { k: "kategori", etiket: "Kategori", tip: "secim", secenek: GIDER_KATEGORI.filter(k => k !== "Maaş" && k !== "Avans").map(k => [k, k]) },
    { k: "tedarikci_id", etiket: "Tedarikçi", tip: "secim", secenek: [["", "— Yok —"], ...ted.map(t => [t.id, t.ad])], bosNull: true },
    { k: "odeme_sekli", etiket: "Ödeme şekli", tip: "secim", secenek: ODEME.map(o => [o, o]) },
    { k: "aciklama", etiket: "Açıklama", ek: !(x || hazir) },
    { k: "tarih", etiket: "Tarih", tip: "date", vars: bugun(), zorunlu: true, ek: true }
  ], x || hazir, v => { if (v.tedarikci_id) v.tedarikci_id = Number(v.tedarikci_id); if (v.odeme_sekli === VERESIYE && !v.tedarikci_id) throw new Error("Veresiye alımda tedarikçi seçin"); return x ? DB.guncelle("giderler", x.id, v) : DB.ekle("giderler", v); }, x && (() => DB.sil("giderler", x.id)));
  const ts = document.querySelector('#frm [name="tedarikci_id"]');
  if (ts && !x) ts.onchange = () => { const g = son.find(y => y.tedarikci_id == ts.value && !y.kaynak); if (g) { $('#frm [name="kategori"]').value = g.kategori; $('#frm [name="odeme_sekli"]').value = g.odeme_sekli || "Nakit"; } };
}
function hizliGiderler(son, ted) {
  const say = {};
  son.filter(g => !g.kaynak).forEach(g => { const k = [g.kategori, g.tedarikci_id || "", g.aciklama || ""].join("|"); say[k] = say[k] || { n: 0, g }; say[k].n++; });
  let l = Object.values(say).sort((a, b) => b.n - a.n).slice(0, 6).map(x => ({ kategori: x.g.kategori, tedarikci_id: x.g.tedarikci_id, aciklama: x.g.aciklama, odeme_sekli: x.g.odeme_sekli }));
  if (!l.length) l = [{ kategori: "Malzeme / Hammadde", aciklama: "Süt" }, { kategori: "Malzeme / Hammadde", aciklama: "Kahve çekirdeği" }, { kategori: "Ambalaj / Sarf", aciklama: "Bardak / ambalaj" }, { kategori: "Diğer", aciklama: "Temizlik malzemesi" }];
  const ad = h => h.aciklama || (ted.find(t => t.id == h.tedarikci_id) || {}).ad || h.kategori;
  return l.map(h => `<button class="cip" onclick="giderForm(null,${ref({ ...h, odeme_sekli: h.odeme_sekli || "Nakit" })})">${esc(ad(h))}</button>`).join("");
}

/* ---------- Tedarikçiler ---------- */
const VERESIYE = "Veresiye (borç)";
async function tedarikciBorclari() {
  const [alim, od] = await Promise.all([DB.liste("giderler", { esit: { odeme_sekli: VERESIYE } }), DB.liste("tedarikci_odemeleri")]);
  const b = {};
  alim.forEach(g => { if (g.tedarikci_id) b[g.tedarikci_id] = (b[g.tedarikci_id] || 0) + Number(g.tutar); });
  od.forEach(o => b[o.tedarikci_id] = (b[o.tedarikci_id] || 0) - Number(o.tutar));
  return b;
}
async function tedarikciGorunum() {
  const [r, borc] = await Promise.all([DB.liste("tedarikciler", { sira: "ad" }), tedarikciBorclari()]);
  const toplam = Object.values(borc).reduce((s, x) => s + Math.max(0, x), 0);
  return `<div class="satir"><b>${r.length} tedarikçi</b><span class="bos"></span>${yazabilir() ? '<button class="btn" onclick="tedarikciForm()">+ Tedarikçi ekle</button>' : ""}</div>
  <div class="ozet" style="margin-bottom:12px"><small>Tedarikçilere toplam borç</small><b class="${toplam > 0 ? "eksi" : ""}">${TL(toplam)}</b></div>
  <div class="kart">${r.length ? r.map(t => { const b = borc[t.id] || 0; return `<div class="pkart"><div class="ad">${esc(t.ad)} ${t.aktif ? "" : '<span class="etiket pasif">pasif</span>'}<small>${esc(t.kategori || "")}${t.yetkili ? " · " + esc(t.yetkili) : ""}</small>${t.notlar ? `<small>${esc(t.notlar)}</small>` : ""}<small class="${b > 0.009 ? "eksi" : ""}" style="font-weight:600">Borç: ${TL(b)}</small></div>
  ${t.telefon ? `<a class="btn ikincil kucuk" style="text-decoration:none" href="tel:${esc(t.telefon)}">📞</a>` : ""}
  <button class="btn ikincil kucuk" onclick="tedarikciHesap(${t.id})">Hesap</button>
  ${yazabilir() ? `${b > 0.009 ? `<button class="btn kucuk" onclick="tedarikciOdemeForm(${t.id})">Öde</button>` : ""}<button class="ikon" onclick="tedarikciForm(${ref(t)})">✏️</button>` : ""}</div>`; }).join("") : '<div class="soluk">Henüz tedarikçi yok.</div>'}</div>
  <div class="soluk">Veresiye alımı Giderler'den "Ödeme şekli: ${VERESIYE}" seçerek girin. Tedarikçiye ödeme yapınca borç düşer (gider tekrar yazılmaz).</div>`;
}
function tedarikciForm(x) {
  form(x ? "Tedarikçiyi düzenle" : "Yeni tedarikçi", [
    { k: "ad", etiket: "Firma adı", zorunlu: true },
    { k: "kategori", etiket: "Ne tedarik ediyor? (kahve, süt, ambalaj…)" },
    { k: "yetkili", etiket: "Yetkili kişi", ek: true },
    { k: "telefon", etiket: "Telefon", tip: "tel" },
    { k: "notlar", etiket: "Not", tip: "metin", ek: true },
    { k: "aktif", etiket: "Durum", tip: "secim", secenek: [["true", "Aktif"], ["false", "Pasif (artık çalışmıyoruz)"]], bool: true, vars: "true", ek: true }
  ], x ? { ...x, aktif: String(x.aktif) } : null, v => x ? DB.guncelle("tedarikciler", x.id, v) : DB.ekle("tedarikciler", v), x && (() => DB.sil("tedarikciler", x.id)));
}
function tedarikciOdemeForm(id, x) {
  form(x ? "Ödemeyi düzenle" : "Tedarikçiye ödeme", [
    { k: "tarih", etiket: "Tarih", tip: "date", vars: bugun(), zorunlu: true },
    { k: "tutar", etiket: "Tutar (₺)", tip: "number", zorunlu: true },
    { k: "odeme_sekli", etiket: "Ödeme şekli", tip: "secim", secenek: ODEME.filter(o => o !== VERESIYE).map(o => [o, o]) },
    { k: "aciklama", etiket: "Açıklama", ek: true }
  ], x, v => { v.tedarikci_id = id; return x ? DB.guncelle("tedarikci_odemeleri", x.id, v) : DB.ekle("tedarikci_odemeleri", v); }, x && (() => DB.sil("tedarikci_odemeleri", x.id)));
}
async function tedarikciHesap(id) {
  try {
    const [t] = (await DB.liste("tedarikciler")).filter(x => x.id == id);
    const [alim, od] = await Promise.all([DB.liste("giderler", { esit: { tedarikci_id: id } }), DB.liste("tedarikci_odemeleri", { esit: { tedarikci_id: id } })]);
    const h = [...alim.map(g => ({ tarih: g.tarih, ac: g.aciklama || g.kategori, borc: g.odeme_sekli === VERESIYE ? Number(g.tutar) : 0, pesin: g.odeme_sekli === VERESIYE ? 0 : Number(g.tutar), sekil: g.odeme_sekli })),
               ...od.map(o => ({ tarih: o.tarih, ac: "Ödeme" + (o.aciklama ? " – " + o.aciklama : ""), odeme: Number(o.tutar), sekil: o.odeme_sekli, kayit: o }))].sort((a, b) => a.tarih < b.tarih ? -1 : a.tarih > b.tarih ? 1 : 0);
    let bakiye = 0;
    const satir = h.map(x => { bakiye += (x.borc || 0) - (x.odeme || 0);
      const tutar = x.borc ? `<b class="eksi">+${TL(x.borc)}</b>` : x.odeme ? `<b class="arti">−${TL(x.odeme)}</b>` : `<span class="soluk">${TL(x.pesin)} peşin</span>`;
      return `<div class="pkart" ${tikla(x.kayit && yazabilir(), `kapat();tedarikciOdemeForm(${id},${ref(x.kayit)})`)}><div class="ad">${esc(x.ac)}<small>${tarihTR(x.tarih)} · ${esc(x.sekil || "")} · Bakiye ${TL(bakiye)}</small></div>${tutar}</div>`; }).reverse().join("");
    pencere(`<h2>${esc(t.ad)}</h2><div class="ozet" style="margin-bottom:10px"><small>Kalan borç</small><b class="${bakiye > 0.009 ? "eksi" : ""}">${TL(bakiye)}</b></div>
    ${detay(`Borç = Veresiye alımlar − Ödemeler = ${TL(topla(h, "borc"))} − ${TL(topla(h, "odeme"))} = <b>${TL(bakiye)}</b><br>Peşin alımlar toplamı: ${TL(topla(h, "pesin"))}`)}
    ${satir || '<div class="soluk">Hareket yok</div>'}<div class="butonlar"><button class="btn" onclick="kapat()">Kapat</button></div>`);
  } catch (e) { hata(e); }
}

/* ---------- Ödeme takvimi ---------- */
function gunFarki(t) { return Math.round((new Date(t + "T12:00:00") - new Date(bugun() + "T12:00:00")) / 864e5); }
function ayEkle(t) { let [y, a, g] = t.split("-").map(Number); a++; if (a > 12) { a = 1; y++; } g = Math.min(g, new Date(y, a, 0).getDate()); return y + "-" + pad(a) + "-" + pad(g); }
function kalanYazi(t) { const f = gunFarki(t); return f < 0 ? `<span class="eksi">${-f} gün gecikti</span>` : f === 0 ? '<span class="eksi">Bugün son gün</span>' : f <= 7 ? `<span style="color:var(--a)">${f} gün kaldı</span>` : `<span class="soluk">${f} gün kaldı</span>`; }
async function odemelerGorunum() {
  const r = await DB.liste("odemeler", { sira: "son_tarih" });
  const bekl = r.filter(x => !x.odendi), od = r.filter(x => x.odendi).sort((a, b) => (b.odeme_tarihi || "").localeCompare(a.odeme_tarihi || "")).slice(0, 20);
  const grup = [["Gecikmiş", bekl.filter(x => gunFarki(x.son_tarih) < 0)], ["7 gün içinde", bekl.filter(x => gunFarki(x.son_tarih) >= 0 && gunFarki(x.son_tarih) <= 7)], ["Yaklaşan", bekl.filter(x => gunFarki(x.son_tarih) > 7)]];
  const satir = x => `<div class="pkart"><div class="ad">${esc(x.baslik)} ${x.tekrar === "aylik" ? '<span class="etiket">her ay</span>' : ""}<small>${esc(x.kategori)} · Son gün ${tarihTR(x.son_tarih)} · ${kalanYazi(x.son_tarih)}</small>${x.notlar ? `<small>${esc(x.notlar)}</small>` : ""}</div><b>${TL(x.tutar)}</b>
    ${yazabilir() ? `<button class="btn kucuk" onclick="odemeYap(${ref(x)})">Ödendi</button><button class="ikon" onclick="odemeForm(${ref(x)})">✏️</button>` : ""}</div>`;
  return `<div class="satir"><b>${bekl.length} bekleyen ödeme · ${TL(topla(bekl, "tutar"))}</b><span class="bos"></span>${yazabilir() ? '<button class="btn" onclick="odemeForm()">+ Ödeme ekle</button>' : ""}</div>
  ${grup.filter(g => g[1].length).map(([b, l]) => `<div class="kart"><h3>${b} (${l.length})</h3>${l.map(satir).join("")}</div>`).join("") || '<div class="kart soluk">Bekleyen ödeme yok.</div>'}
  ${od.length ? `<div class="kart"><h3>Son ödenenler</h3>${od.map(x => `<div class="pkart"><div class="ad">${esc(x.baslik)}<small>Ödendi ${tarihTR(x.odeme_tarihi)} · Son gün ${tarihTR(x.son_tarih)}</small></div><span class="arti">${TL(x.tutar)}</span>${yazabilir() ? `<button class="btn ikincil kucuk" onclick="takvimOdemeGeriAl(${x.id})">Geri al</button>` : ""}</div>`).join("")}</div>` : ""}
  <div class="soluk">"Ödendi" deyince tutar gidere otomatik işlenir. "Her ay" seçilen ödemeler için bir sonraki ayın kaydı kendiliğinden açılır.</div>`;
}
function odemeForm(x) {
  form(x ? "Ödemeyi düzenle" : "Yeni ödeme (hatırlatma)", [
    { k: "baslik", etiket: "Ne ödenecek? (ör. Dükkan kirası)", zorunlu: true },
    { k: "kategori", etiket: "Kategori", tip: "secim", secenek: GIDER_KATEGORI.filter(k => k !== "Maaş" && k !== "Avans").map(k => [k, k]) },
    { k: "tutar", etiket: "Tutar (₺) – bilinmiyorsa tahmini", tip: "number" },
    { k: "son_tarih", etiket: "Son ödeme tarihi", tip: "date", zorunlu: true },
    { k: "tekrar", etiket: "Tekrar", tip: "secim", secenek: [["aylik", "Her ay"], ["yok", "Tek sefer"]] },
    { k: "notlar", etiket: "Not (IBAN, abone no…)", tip: "metin", ek: true }
  ], x, v => x ? DB.guncelle("odemeler", x.id, v) : DB.ekle("odemeler", { ...v, odendi: false }), x && (() => DB.sil("odemeler", x.id)));
}
function odemeYap(x) {
  form(`${esc(x.baslik)} – Ödendi`, [
    { k: "tutar", etiket: "Ödenen tutar (₺)", tip: "number", zorunlu: true },
    { k: "tarih", etiket: "Ödeme tarihi", tip: "date", vars: bugun(), zorunlu: true },
    { k: "odeme_sekli", etiket: "Ödeme şekli", tip: "secim", secenek: ODEME.filter(o => o !== VERESIYE).map(o => [o, o]) }
  ], { tutar: x.tutar }, async v => {
    await DB.guncelle("odemeler", x.id, { odendi: true, odeme_tarihi: v.tarih, tutar: v.tutar });
    if (v.tutar > 0) await DB.ekle("giderler", { tarih: v.tarih, kategori: x.kategori, aciklama: x.baslik, tutar: v.tutar, odeme_sekli: v.odeme_sekli, kaynak: "odeme", kaynak_id: x.id });
    if (x.tekrar === "aylik") await DB.ekle("odemeler", { baslik: x.baslik, kategori: x.kategori, tutar: x.tutar, son_tarih: ayEkle(x.son_tarih), tekrar: "aylik", odendi: false, notlar: x.notlar });
  });
}
async function takvimOdemeGeriAl(id) {
  if (!confirm("Ödeme geri alınsın mı? (Gider kaydı silinir)")) return;
  try {
    for (const g of await DB.liste("giderler", { esit: { kaynak: "odeme", kaynak_id: id } })) await DB.sil("giderler", g.id);
    await DB.guncelle("odemeler", id, { odendi: false, odeme_tarihi: null }); toast("Geri alındı"); ciz();
  } catch (e) { hata(e); }
}

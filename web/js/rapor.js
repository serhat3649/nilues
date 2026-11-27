/* =====================================================
   NILUES – Rapor: özet ve ortaklık
   ===================================================== */
"use strict";

async function raporGorunum() {
  return altMenu("rSekme", [["ozet", "Özet"], ["ortak", "Ortaklık"]]) + await (S.rSekme === "ortak" ? ortakGorunum : ozetGorunum)();
}

/* ---------- Özet ---------- */
async function ozetGorunum() {
  const [b, s] = ayAraligi(S.ay);
  const ilk = ayAraligi(ayKaydir(S.ay, -11))[0];
  const [sat12, gid12, ortak, har, odm, blg, per, borc] = await Promise.all([
    DB.liste("satislar", { kol: "tarih", bas: ilk, son: s, sira: "tarih" }),
    DB.liste("giderler", { kol: "tarih", bas: ilk, son: s, sira: "tarih" }),
    DB.liste("ortaklar"), DB.liste("ortak_hareketleri"),
    DB.liste("odemeler", { esit: { odendi: false }, sira: "son_tarih" }), DB.liste("personel_belgeleri"), DB.liste("personel"),
    tedarikciBorclari()
  ]);
  const uyari = [];
  odm.filter(x => gunFarki(x.son_tarih) <= 7).forEach(x => uyari.push(`📅 <b>${esc(x.baslik)}</b> ${TL(x.tutar)} · ${kalanYazi(x.son_tarih)}`));
  blg.filter(x => x.gecerlilik_tarihi && gunFarki(x.gecerlilik_tarihi) <= 30).forEach(x => { const p = per.find(y => y.id == x.personel_id); if (p && p.aktif) uyari.push(`📄 <b>${esc(p.ad)}</b> – ${esc(x.tur)} · ${sureYazi(x.gecerlilik_tarihi)}`); });
  const borcTop = Object.values(borc).reduce((a, x) => a + Math.max(0, x), 0);
  const sat = sat12.filter(x => x.tarih >= b), gid = gid12.filter(x => x.tarih >= b);
  const nakit = topla(sat, "nakit"), kart = topla(sat, "kart"), ciro = nakit + kart;
  const gider = topla(gid, "tutar"), net = ciro - gider;
  const pers = topla(gid.filter(x => x.kategori === "Maaş" || x.kategori === "Avans"), "tutar");
  const bg = sat.find(x => x.tarih === bugun());

  const kat = {}; gid.forEach(g => kat[g.kategori] = (kat[g.kategori] || 0) + Number(g.tutar));
  const katS = Object.entries(kat).sort((a, b) => b[1] - a[1]); const katMax = Math.max(1, ...katS.map(x => x[1]));
  const gMax = Math.max(1, ...sat.map(x => Number(x.nakit) + Number(x.kart)));

  let aylar = ""; for (let i = 0; i < 12; i++) {
    const m = ayKaydir(S.ay, -i), [mb, ms] = ayAraligi(m);
    const c = topla(sat12.filter(x => x.tarih >= mb && x.tarih <= ms), x => Number(x.nakit) + Number(x.kart));
    const g = topla(gid12.filter(x => x.tarih >= mb && x.tarih <= ms), "tutar");
    if (c || g) aylar += `<tr><td>${ayAdi(m)}</td><td class="s">${TL(c)}</td><td class="s">${TL(g)}</td><td class="s ${c - g >= 0 ? "arti" : "eksi"}">${TL(c - g)}</td></tr>`;
  }
  const oha = ortakHesap(ortak, har, S.ay), oh = oha.filter(o => o.ayAldi > 0), ortakAldi = topla(oh, "ayAldi"), alacak = oha.filter(o => o.kalan > 0.009);

  return `${uyari.length ? `<div class="kart uyari"><h3>Dikkat (${uyari.length})</h3>${uyari.map(u => `<div style="padding:4px 0">${u}</div>`).join("")}</div>` : ""}
  <div class="satir">${ayCubugu()}<span class="bos"></span><button class="btn ikincil kucuk" onclick="muhasebePaketi()">📊 Muhasebeci paketi</button></div>
  <div class="ozetler">
    <div class="ozet"><small>Bugünkü satış</small><b>${bg ? TL(Number(bg.nakit) + Number(bg.kart)) : "—"}</b></div>
    <div class="ozet"><small>Aylık ciro</small><b>${TL(ciro)}</b><div class="soluk">Nakit ${TL(nakit)} · Kart ${TL(kart)}</div></div>
    <div class="ozet"><small>Aylık gider</small><b>${TL(gider)}</b><div class="soluk">Personel ${TL(pers)}</div></div>
    <div class="ozet"><small>Net kâr</small><b class="${net >= 0 ? "arti" : "eksi"}">${TL(net)}</b></div>
    <div class="ozet"><small>Tedarikçilere borç</small><b class="${borcTop > 0.009 ? "eksi" : ""}">${TL(borcTop)}</b></div>
    <div class="ozet"><small>Bekleyen ödemeler</small><b>${TL(topla(odm, "tutar"))}</b><div class="soluk">${odm.length} kalem</div></div>
  </div>
  ${detay(`Net kâr = Ciro − Gider = ${TL(ciro)} − ${TL(gider)} = <b>${TL(net)}</b>`)}
  <div class="kart"><h3>Gider dağılımı</h3>${katS.length ? katS.map(([k, v]) => `<div class="bar"><span>${esc(k)}</span><div class="cubuk" style="width:${v / katMax * 55}%"></div><span class="deger">${TL(v)}</span></div>`).join("") : '<div class="soluk">Bu ay gider yok.</div>'}</div>
  <div class="kart"><h3>Günlük ciro</h3>${sat.length ? sat.map(x => { const t = Number(x.nakit) + Number(x.kart); return `<div class="bar"><span>${tarihTR(x.tarih)}</span><div class="cubuk" style="width:${t / gMax * 55}%"></div><span class="deger">${TL(t)}</span></div>`; }).join("") : '<div class="soluk">Bu ay satış girilmemiş.</div>'}</div>
  <div class="kart"><h3>Son 12 ay</h3><div class="tablo"><table><tr><th>Ay</th><th class="s">Ciro</th><th class="s">Gider</th><th class="s">Net</th></tr>${aylar || '<tr><td colspan="4" class="soluk">Kayıt yok</td></tr>'}</table></div></div>
  ${alacak.length ? `<div class="kart"><h3>Ortaklara geri ödenecek</h3>${alacak.map(o => `<div class="bar"><span>${esc(o.ad)}</span><span class="deger">${TL(o.kalan)}</span></div>`).join("")}</div>` : ""}
  ${ortakAldi ? `<div class="kart"><h3>Ortakların kasadan aldığı – ${ayAdi(S.ay)}</h3>${oh.map(o => `<div class="bar"><span>${esc(o.ad)}</span><span class="deger">${TL(o.ayAldi)}</span></div>`).join("")}${detay(`Net kâr − Ortakların aldığı = ${TL(net)} − ${TL(ortakAldi)} = <b>${TL(net - ortakAldi)}</b> (işletmede kalan)`)}</div>` : ""}`;
}

/* ---------- Ortaklık ---------- */
function ortakHesap(ortaklar, har, ay) {
  const kk = o => topla(har.filter(x => x.ortak_id == o.id && (x.tip === "sermaye" || x.tip === "masraf")), "tutar");
  const toplam = topla(ortaklar, kk), dusen = ortaklar.length ? toplam / ortaklar.length : 0;
  return ortaklar.map(o => {
    const h = har.filter(x => x.ortak_id == o.id);
    const koyulan = kk(o), fazla = koyulan - dusen;
    const geri = topla(h.filter(x => x.tip === "geri_odeme"), "tutar");
    const aldi = topla(h.filter(x => x.tip === "kasadan_aldi"), "tutar");
    const ayAldi = ay ? topla(h.filter(x => x.tip === "kasadan_aldi" && x.tarih.startsWith(ay)), "tutar") : 0;
    return { ...o, koyulan, dusen, fazla, geri, kalan: Math.max(0, fazla - geri), aldi, ayAldi, toplam, n: ortaklar.length };
  });
}
async function ortakGorunum() {
  const [ort, har] = await Promise.all([DB.liste("ortaklar"), DB.liste("ortak_hareketleri", { sira: "tarih", artan: false })]);
  const h = ortakHesap(ort, har, S.ay), ad = id => (ort.find(o => o.id == id) || {}).ad || "?";
  const ayHar = har.filter(x => x.tarih.startsWith(S.ay));
  return `<div class="satir">${ayCubugu()}<span class="bos"></span>${yazabilir() ? '<button class="btn" onclick="hareketForm()">+ Hareket</button>' : ""}</div>
  <div class="ozetler">
    <div class="ozet"><small>Toplam konulan</small><b>${TL(topla(h, "koyulan"))}</b></div>
    <div class="ozet"><small>Kasadan alınan (${AYLAR[+S.ay.slice(5) - 1]})</small><b>${TL(topla(h, "ayAldi"))}</b></div>
  </div>
  <div class="kart"><h3>Ortaklar</h3>${h.map(o => `<div class="pkart" ${tikla(yazabilir(), `ortakForm(${ref({ id: o.id, ad: o.ad })})`)}><div class="ad">${esc(o.ad)}<small>Koyduğu ${TL(o.koyulan)} · Kasadan aldığı ${TL(o.ayAldi)} (bu ay), ${TL(o.aldi)} (toplam)</small></div>
    <div style="text-align:right">${o.kalan > 0.009 ? `<small class="soluk">Alacağı</small><br><b class="arti">${TL(o.kalan)}</b>` : `<small class="soluk">${o.fazla < -0.009 ? "Eksik" : "Denk"}</small><br><b class="${o.fazla < -0.009 ? "eksi" : ""}">${TL(o.fazla < 0 ? o.fazla : 0)}</b>`}</div></div>`).join("") || '<div class="soluk">Ortak ekleyin.</div>'}
  ${h.length ? detay(`Payına düşen = Toplam konulan ÷ Ortak sayısı = ${TL(h[0].toplam)} ÷ ${h[0].n} = ${TL(h[0].dusen)}<br>` + h.map(o => `${esc(o.ad)}: ${TL(o.koyulan)} − ${TL(o.dusen)} − ${TL(o.geri)} (geri aldığı) = <b>${TL(o.fazla - o.geri)}</b>`).join("<br>") + `<br>Artı = alacaklı (ilk kazançtan ödenir), eksi = eksik koymuş`) : ""}
  ${yazabilir() ? '<button class="btn ikincil kucuk" style="margin-top:8px" onclick="ortakForm()">+ Ortak ekle</button>' : ""}</div>
  <div class="kart"><h3>Hareketler – ${ayAdi(S.ay)}</h3>
  ${ayHar.map(x => `<div class="pkart" ${tikla(yazabilir(), `hareketForm(${ref(x)})`)}><div class="ad">${esc(ad(x.ortak_id))}<small>${tarihTR(x.tarih)} · ${HAREKET[x.tip] || x.tip}${x.aciklama ? " · " + esc(x.aciklama) : ""}</small></div><b>${TL(x.tutar)}</b></div>`).join("") || '<div class="soluk">Bu ay hareket yok.</div>'}</div>
  <div class="soluk">Ortaklar eşit paylı. Kasadan alınan para gider sayılmaz.</div>`;
}
function ortakForm(x) {
  form(x ? "Ortağı düzenle" : "Yeni ortak", [{ k: "ad", etiket: "Ad soyad", zorunlu: true }], x,
    v => x ? DB.guncelle("ortaklar", x.id, v) : DB.ekle("ortaklar", v), x && (() => DB.sil("ortaklar", x.id)));
}
async function hareketForm(x) {
  const ort = await DB.liste("ortaklar");
  if (!ort.length) return toast("Önce ortak ekleyin");
  form(x ? "Hareketi düzenle" : "Ortak hareketi", [
    { k: "ortak_id", etiket: "Ortak", tip: "secim", secenek: ort.map(o => [o.id, o.ad]) },
    { k: "tip", etiket: "Tür", tip: "secim", secenek: Object.entries(HAREKET) },
    { k: "tutar", etiket: "Tutar (₺)", tip: "number", zorunlu: true },
    { k: "tarih", etiket: "Tarih", tip: "date", vars: bugun(), zorunlu: true, ek: true },
    { k: "aciklama", etiket: "Açıklama", ek: true }
  ], x, v => { v.ortak_id = Number(v.ortak_id); return x ? DB.guncelle("ortak_hareketleri", x.id, v) : DB.ekle("ortak_hareketleri", v); }, x && (() => DB.sil("ortak_hareketleri", x.id)));
}

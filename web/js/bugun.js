/* =====================================================
   NILUES – Bugün ekranı (müdürün günlük işi)
   ===================================================== */
"use strict";

const GUN_ADI = ["Pazar","Pazartesi","Salı","Çarşamba","Perşembe","Cuma","Cumartesi"];
async function bugunGorunum() {
  const t = S.gun;
  const [sat, per, pua, vard, son, ted, odm, blg] = await Promise.all([
    DB.liste("satislar", { esit: { tarih: t } }), DB.liste("personel", { sira: "ad" }), DB.liste("puantaj", { esit: { tarih: t } }),
    DB.liste("vardiyalar", { kol: "tarih", bas: haftaBasi(t), son: gunEkle(haftaBasi(t), 6), sira: "baslangic" }), DB.liste("giderler", { kol: "tarih", bas: gunEkle(t, -120), son: t, sira: "tarih", artan: false }),
    DB.liste("tedarikciler"), DB.liste("odemeler", { esit: { odendi: false }, sira: "son_tarih" }), DB.liste("personel_belgeleri")]);
  const x = sat[0] || {}, d = new Date(t + "T12:00:00"), bg = t === bugun();
  const uyari = [];
  odm.filter(o => gunFarki(o.son_tarih) <= 7).forEach(o => uyari.push(`<div class="pkart" onclick="S.sekme='para';S.paSekme='odeme';ciz()" style="cursor:pointer"><div class="ad">📅 ${esc(o.baslik)}<small>${kalanYazi(o.son_tarih)}</small></div><b>${TL(o.tutar)}</b></div>`));
  blg.filter(b => b.gecerlilik_tarihi && gunFarki(b.gecerlilik_tarihi) <= 30).forEach(b => { const p = per.find(y => y.id == b.personel_id); if (p && p.aktif) uyari.push(`<div class="pkart"><div class="ad">📄 ${esc(p.ad)} – ${esc(b.tur)}<small>${sureYazi(b.gecerlilik_tarihi)}</small></div></div>`); });
  const gunGid = son.filter(g => g.tarih === t);
  const satirlar = puantajSatirlari(per, pua, vard, t);
  return `<div class="gunbas"><button class="btn ikincil kucuk" onclick="gunKaydir(-1)">‹</button><div><b>${bg ? "Bugün" : GUN_ADI[d.getDay()]}</b><small>${d.getDate()} ${AYLAR[d.getMonth()]} ${bg ? GUN_ADI[d.getDay()] : d.getFullYear()}</small></div><button class="btn ikincil kucuk" onclick="gunKaydir(1)" ${bg ? "disabled" : ""}>›</button></div>
  ${tatil(t) ? `<div class="kart uyari">🇹🇷 <b>Resmi tatil: ${esc(tatil(t).ad)}</b></div>` : ""}
  ${S.yedekIzin ? `<div class="kart uyari">💾 <b>Yedek alınamadı</b><div class="soluk">Tarayıcı, yedek klasörüne yazmak için izin istiyor.</div><button class="btn kucuk" style="margin-top:8px" onclick="Yedek.izinVerVeYedekle()">İzin ver ve yedekle</button></div>` : ""}
  ${uyari.length ? `<div class="kart uyari"><h3>Dikkat</h3>${uyari.join("")}</div>` : ""}
  <div class="kart"><h3>💰 Satış</h3><div class="iki"><div class="alan"><label>Nakit (₺)</label><input id="b-nakit" inputmode="decimal" value="${x.id ? sayi(x.nakit) : ""}" placeholder="0" oninput="satisTopla()"></div><div class="alan"><label>Kart (₺)</label><input id="b-kart" inputmode="decimal" value="${x.id ? sayi(x.kart) : ""}" placeholder="0" oninput="satisTopla()"></div></div>
  <div class="satir" style="margin:0"><span class="soluk">Toplam</span><span class="bos"></span><b id="b-top" style="font-size:18px">${TL(Number(x.nakit || 0) + Number(x.kart || 0))}</b></div></div>
  <div class="kart" id="gunluk"><h3>👥 Kim çalıştı?</h3>${satirlar || '<div class="soluk">Personel sekmesinden çalışan ekleyin.</div>'}</div>
  <button class="btn genis" onclick="gunuKaydet()">💾 Kaydet</button>
  <div class="kart"><h3>🧾 Gider ekle</h3><div class="cipler">${hizliGiderler(son, ted)}<button class="cip arti-cip" onclick="giderForm()">+ Başka</button></div>
  ${gunGid.length ? `<div style="margin-top:10px">${gunGid.map(g => `<div class="pkart" ${tikla(!g.kaynak, `giderForm(${ref(g)})`)}><div class="ad">${esc(g.aciklama || g.kategori)}<small>${esc(g.kategori)}${g.odeme_sekli ? " · " + esc(g.odeme_sekli) : ""}</small></div><b>${TL(g.tutar)}</b></div>`).join("")}<div class="satir" style="margin:6px 0 0"><span class="soluk">Günün gideri</span><span class="bos"></span><b>${TL(topla(gunGid, "tutar"))}</b></div></div>` : ""}</div>`;
}
function satisTopla() { $("#b-top").textContent = TL(sayiOku($("#b-nakit").value) + sayiOku($("#b-kart").value)); }
async function gunuKaydet() {
  try {
    const n = $("#b-nakit").value.trim(), k = $("#b-kart").value.trim();
    const eski = (await DB.liste("satislar", { esit: { tarih: S.gun } }))[0];
    if (n || k || eski) await DB.upsert("satislar", { tarih: S.gun, nakit: sayiOku(n), kart: sayiOku(k), notlar: eski ? eski.notlar : null }, ["tarih"]);
    await gunlukKaydet();
    toast("Kaydedildi ✓"); ciz();
  } catch (e) { /* hata gösterildi */ }
}

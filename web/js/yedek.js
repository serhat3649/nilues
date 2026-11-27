/* =====================================================
   NILUES – Laptopa otomatik yedekleme ve geri yükleme
   Klasör yapısı:
     <Seçilen klasör>/
       2026-11 Kasım/
         Nilues_muhasebe_2026-11.xlsx
         2026-11-26/
           Nilues_gun_2026-11-26.xlsx   (o günün kayıtları, okunabilir)
           Nilues_gun_2026-11-26.json   (o günün kayıtları)
           Nilues_tam_yedek_2026-11-26.json  (sadece yedek alınan gün: bütün veriler, geri yükleme için)
       Belgeler/<Personel adı>/<belge>
   Program her açılışta, son yedekten bugüne kadar atlanan günlerin klasörlerini de oluşturur.
   ===================================================== */
"use strict";

// Yedeklenen tablolar (geri yüklemede bu sırayla eklenir, tersine silinir)
const YEDEK_TABLOLAR = ["personel", "tedarikciler", "satislar", "puantaj", "avanslar", "maas_odemeleri", "giderler", "ortaklar",
  "ortak_hareketleri", "odemeler", "tedarikci_odemeleri", "vardiyalar", "personel_belgeleri", "tatiller"];
// Günlük klasöre girecek kayıtlar: tablo → tarih alanı
const GUNLUK_ALAN = { satislar: "tarih", giderler: "tarih", puantaj: "tarih", avanslar: "tarih", vardiyalar: "tarih", tedarikci_odemeleri: "tarih",
  ortak_hareketleri: "tarih", odemeler: "odeme_tarihi", maas_odemeleri: "odeme_tarihi" };
const EN_FAZLA_GUN = 62;
const temizAd = s => String(s).replace(/[\\/:*?"<>|]/g, "-");

// Masaüstü programında (Windows) dosyalar doğrudan yazılır; tarayıcıda klasör izni kullanılır
const MASAUSTU = () => window.niluesMasaustu;

const Yedek = {
  destek: () => !!MASAUSTU() || "showDirectoryPicker" in window,

  /* ---------- Klasör bilgisini tarayıcıda saklama (IndexedDB) ---------- */
  _kv(yaz, deger) {
    return new Promise((ok, red) => {
      const r = indexedDB.open("nilues", 1);
      r.onupgradeneeded = () => r.result.createObjectStore("kv");
      r.onerror = () => red(r.error);
      r.onsuccess = () => {
        const st = r.result.transaction("kv", yaz ? "readwrite" : "readonly").objectStore("kv");
        const q = yaz ? st.put(deger, "yedekKlasor") : st.get("yedekKlasor");
        q.onsuccess = () => ok(q.result); q.onerror = () => red(q.error);
      };
    });
  },
  async klasor() {
    if (MASAUSTU()) { const b = await MASAUSTU().bilgi(); return { name: b.ad, yol: b.yol, masaustu: true, parcalar: [] }; }
    return this._kv(false).catch(() => null);
  },
  async izin(h, sor) {
    if (h.masaustu || !h.queryPermission) return true;
    let d = await h.queryPermission({ mode: "readwrite" });
    if (d !== "granted" && sor) d = await h.requestPermission({ mode: "readwrite" });
    return d === "granted";
  },
  sonYedek: () => localStorage.getItem("nilues_son_yedek"),

  /* ---------- Dosya işlemleri ---------- */
  async _dizin(kok, yol) {
    if (kok.masaustu) return { ...kok, parcalar: [...kok.parcalar, ...yol] };
    let d = kok; for (const p of yol) d = await d.getDirectoryHandle(temizAd(p), { create: true }); return d;
  },
  async _yaz(dizin, ad, icerik) {
    if (dizin.masaustu) { if (icerik instanceof Blob) icerik = await icerik.arrayBuffer(); if (icerik instanceof ArrayBuffer) icerik = new Uint8Array(icerik); return MASAUSTU().yaz(dizin.parcalar, ad, icerik); }
    const f = await dizin.getFileHandle(temizAd(ad), { create: true }); const w = await f.createWritable(); await w.write(icerik); await w.close();
  },
  async _var(dizin, ad) {
    if (dizin.masaustu) return MASAUSTU().varMi(dizin.parcalar, ad);
    try { await dizin.getFileHandle(temizAd(ad)); return true; } catch { return false; }
  },

  /* ---------- Kullanıcı işlemleri ---------- */
  async klasorSec() {
    try {
      if (MASAUSTU()) { if (await MASAUSTU().klasorSec()) { await this.calistir(true); ciz(); } return; }
      const h = await window.showDirectoryPicker({ id: "nilues-yedek", mode: "readwrite", startIn: "documents" });
      await this._kv(true, h); S.yedekIzin = false;
      await this.calistir(true);
    } catch (e) { if (e.name !== "AbortError") hata(e); }
  },
  // Program açılınca çağrılır: izin varsa sessizce yedek alır, yoksa Bugün ekranında uyarı gösterir
  async otomatik() {
    if (!yazabilir() || !this.destek()) return;
    const h = await this.klasor(); if (!h) return;
    if (!(await this.izin(h, false))) { S.yedekIzin = true; if (S.sekme === "bugun") ciz(); return; }
    await this.calistir(false);
  },
  async izinVerVeYedekle() {
    const h = await this.klasor(); if (!h) return this.klasorSec();
    if (await this.izin(h, true)) { S.yedekIzin = false; await this.calistir(true); ciz(); }
  },

  /* ---------- Yedek alma ---------- */
  async calistir(elle) {
    if (this._calisiyor) return; this._calisiyor = true;
    try {
      const kok = await this.klasor(); if (!kok) throw new Error("Yedek klasörü seçilmemiş");
      const bg = bugun(), son = this.sonYedek();
      // Son yedeğin günü tekrar yazılır (o gün sonradan eklenenler için), sonra bugüne kadar her gün
      let gunler = [bg];
      if (son && son < bg) { gunler = []; for (let t = son; t <= bg && gunler.length < EN_FAZLA_GUN; t = gunEkle(t, 1)) gunler.push(t); }
      if (elle) toast("Yedek alınıyor…");

      const veri = await this.tumVeri();
      if (!window.XLSX) await scriptYukle("lib/xlsx.mini.min.js");
      for (const t of gunler) {
        const ay = t.slice(0, 7), dizin = await this._dizin(kok, [`${ay} ${AYLAR[+ay.slice(5) - 1]}`, t]);
        const gun = this.gunKayitlari(veri, t);
        await this._yaz(dizin, `Nilues_gun_${t}.json`, JSON.stringify({ uygulama: "nilues", tur: "gun", tarih: t, tablolar: gun }, null, 1));
        await this._yaz(dizin, `Nilues_gun_${t}.xlsx`, this.gunExcel(veri, gun, t));
        if (t === bg) await this._yaz(dizin, `Nilues_tam_yedek_${t}.json`, JSON.stringify(veri));
      }
      // Etkilenen ayların muhasebe Excel'i ay klasörüne
      for (const ay of [...new Set(gunler.map(t => t.slice(0, 7)))]) {
        const dizin = await this._dizin(kok, [`${ay} ${AYLAR[+ay.slice(5) - 1]}`]);
        await this._yaz(dizin, `Nilues_muhasebe_${ay}.xlsx`, await muhasebeExcel(ay));
      }
      const yeniBelge = await this.belgeleriKopyala(kok, veri);

      localStorage.setItem("nilues_son_yedek", bg);
      localStorage.setItem("nilues_son_yedek_zaman", new Date().toLocaleString("tr-TR"));
      toast(`Yedek alındı ✓ (${gunler.length} gün${yeniBelge ? `, ${yeniBelge} yeni belge` : ""})`);
      if (S.sekme === "ayarlar") ciz();
    } catch (e) { if (elle) hata(e); else console.error("Otomatik yedek:", e); }
    finally { this._calisiyor = false; }
  },
  async tumVeri() {
    const tablolar = {};
    for (const t of [...YEDEK_TABLOLAR, "profiles"]) tablolar[t] = await DB.liste(t);
    return { uygulama: "nilues", tur: "tam", surum: 1, tarih: new Date().toISOString(), tablolar };
  },
  gunKayitlari(veri, t) {
    const g = {};
    for (const [tablo, alan] of Object.entries(GUNLUK_ALAN)) g[tablo] = veri.tablolar[tablo].filter(x => x[alan] === t);
    return g;
  },
  gunExcel(veri, g, t) {
    const T = veri.tablolar, pAd = id => (T.personel.find(p => p.id == id) || {}).ad || "", tAd = id => (T.tedarikciler.find(x => x.id == id) || {}).ad || "";
    const n = x => yuvarla(Number(x) || 0), s = g.satislar[0] || {}, ciro = n(s.nakit) + n(s.kart), gider = topla(g.giderler, "tutar");
    const wb = XLSX.utils.book_new(), ekle = (ad, aoa) => XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(aoa), ad);
    ekle("Özet", [["NILUES – Gün özeti", tarihTR(t)], [], ["Nakit satış", n(s.nakit)], ["Kartlı satış", n(s.kart)], ["Ciro", ciro], ["Gider", n(gider)], ["Net", n(ciro - gider)]]);
    ekle("Giderler", [["Kategori", "Açıklama", "Tedarikçi", "Ödeme şekli", "Tutar"], ...g.giderler.map(x => [x.kategori, x.aciklama || "", tAd(x.tedarikci_id), x.odeme_sekli || "", n(x.tutar)])]);
    ekle("Puantaj", [["Personel", "Durum", "Giriş", "Çıkış", "Saat", "Mesai"], ...g.puantaj.map(x => [pAd(x.personel_id), DURUM[x.durum], (x.giris || "").slice(0, 5), (x.cikis || "").slice(0, 5), n(x.saat), n(x.mesai)])]);
    ekle("Vardiya", [["Personel", "Başlangıç", "Bitiş", "Not"], ...g.vardiyalar.map(x => [pAd(x.personel_id), x.baslangic.slice(0, 5), x.bitis.slice(0, 5), x.notlar || ""])]);
    ekle("Diğer", [["Tür", "Kişi / firma", "Tutar", "Açıklama"],
      ...g.avanslar.map(x => ["Avans", pAd(x.personel_id), n(x.tutar), x.aciklama || ""]),
      ...g.maas_odemeleri.map(x => ["Maaş ödemesi", pAd(x.personel_id), n(x.odenen), x.donem]),
      ...g.tedarikci_odemeleri.map(x => ["Tedarikçiye ödeme", tAd(x.tedarikci_id), n(x.tutar), x.aciklama || ""]),
      ...g.odemeler.map(x => ["Takvim ödemesi", x.baslik, n(x.tutar), x.kategori]),
      ...g.ortak_hareketleri.map(x => [HAREKET[x.tip] || x.tip, (T.ortaklar.find(o => o.id == x.ortak_id) || {}).ad || "", n(x.tutar), x.aciklama || ""])]);
    return XLSX.write(wb, { bookType: "xlsx", type: "array" });
  },
  // Personel belgeleri: sadece klasörde olmayanlar kopyalanır
  async belgeleriKopyala(kok, veri) {
    let n = 0;
    for (const b of veri.tablolar.personel_belgeleri) {
      const p = veri.tablolar.personel.find(x => x.id == b.personel_id);
      const dizin = await this._dizin(kok, ["Belgeler", p ? p.ad : "Silinmiş personel"]), ad = `${b.tur} - ${b.dosya_adi}`;
      if (await this._var(dizin, ad)) continue;
      try { await this._yaz(dizin, ad, await (await fetch(await DB.dosyaUrl(b.dosya_yolu))).blob()); n++; } catch (e) { console.error("Belge kopyalanamadı:", ad, e); }
    }
    return n;
  },

  /* ---------- Geri yükleme ---------- */
  geriYukleSec() {
    const g = document.createElement("input"); g.type = "file"; g.accept = ".json,application/json";
    g.onchange = async () => {
      try {
        const v = JSON.parse(await g.files[0].text());
        if (v.uygulama !== "nilues" || v.tur !== "tam") throw new Error("Bu dosya tam yedek değil. Gün klasöründeki \"Nilues_tam_yedek_...\" dosyasını seçin.");
        const ozet = YEDEK_TABLOLAR.map(t => `${t}: ${(v.tablolar[t] || []).length}`).join(", ");
        if (!confirm(`${new Date(v.tarih).toLocaleString("tr-TR")} tarihli yedek yüklenecek.\n\nŞu anki bütün kayıtlar silinip yedektekiler yazılacak.\n\n${ozet}\n\nDevam edilsin mi?`)) return;
        await this.geriYukle(v); S.ekTatil = null; toast("Yedek geri yüklendi ✓"); ciz();
      } catch (e) { hata(e); }
    };
    g.click();
  },
  async geriYukle(v) {
    if (!adminMi()) throw new Error("Geri yükleme için müdür yetkisi gerekir");
    toast("Geri yükleniyor…");
    if (DB.mod === "demo") {
      const d = DB._demo(); let seq = d.seq;
      for (const t of YEDEK_TABLOLAR) { d[t] = v.tablolar[t] || []; d[t].forEach(x => { if (x.id > seq) seq = x.id; }); }
      d.seq = seq; DB._kaydet(d); return;
    }
    for (const t of [...YEDEK_TABLOLAR].reverse()) { const { error } = await DB.sb.from(t).delete().gte("id", 0); if (error) throw error; }
    for (const t of YEDEK_TABLOLAR) {
      const l = v.tablolar[t] || [];
      for (let i = 0; i < l.length; i += 500) { const { error } = await DB.sb.from(t).insert(l.slice(i, i + 500)); if (error) throw error; }
    }
    const { error } = await DB.sb.rpc("yedek_sira_duzelt"); if (error) throw error;
    // Kullanıcı rolleri: hesabı hâlâ olanların rol ve personel bağlantısı geri gelir
    for (const p of v.tablolar.profiles || []) await DB.sb.from("profiles").update({ isim: p.isim, rol: p.rol, personel_id: p.personel_id }).eq("id", p.id);
  },
  // Klasör desteği olmayan cihazlarda tam yedeği indirme
  async indir() {
    try { const veri = await this.tumVeri(); pdfPencere([new File([JSON.stringify(veri)], `Nilues_tam_yedek_${bugun()}.json`, { type: "application/json" })], "Tam yedek", "Nilues yedek"); } catch (e) { hata(e); }
  }
};

// Ayarlar ekranındaki yedekleme kartı
async function yedekKarti() {
  if (!yazabilir()) return "";
  const son = localStorage.getItem("nilues_son_yedek_zaman");
  if (!Yedek.destek()) return `<div class="kart"><h3>💾 Yedekleme</h3><div class="soluk">Otomatik klasör yedeği laptoptaki Nilues programında çalışır. Bu cihazdan tam yedeği dosya olarak indirebilirsiniz.</div>
    <div class="satir" style="margin:10px 0 0"><button class="btn ikincil kucuk" onclick="Yedek.indir()">⬇ Tam yedeği indir</button>${adminMi() ? '<button class="btn ikincil kucuk" onclick="Yedek.geriYukleSec()">↩ Yedekten geri yükle</button>' : ""}</div></div>`;
  const h = await Yedek.klasor();
  if (h && h.masaustu) return `<div class="kart"><h3>💾 Otomatik yedekleme</h3><div class="pkart"><div class="ad">📁 ${esc(h.name)}<small>${esc(h.yol)}</small><small>Son yedek: ${son ? esc(son) : "henüz yok"}</small></div></div>
    <div class="soluk" style="margin:8px 0">Program her açıldığında bu klasöre yedek alır; açılmayan günlerin klasörleri de oluşturulur. Klasörü Google Drive / OneDrive içinde seçerseniz yedekler buluta da gider.</div>
    <div class="satir" style="margin:0"><button class="btn ikincil kucuk" onclick="MASAUSTU().klasoruAc()">📂 Klasörü aç</button><button class="btn ikincil kucuk" onclick="Yedek.klasorSec()">Klasörü değiştir</button><button class="btn ikincil kucuk" onclick="Yedek.izinVerVeYedekle()">Şimdi yedek al</button>${adminMi() ? '<button class="btn ikincil kucuk" onclick="Yedek.geriYukleSec()">↩ Geri yükle</button>' : ""}</div></div>`;
  return `<div class="kart"><h3>💾 Otomatik yedekleme</h3>
  ${h ? `<div class="pkart"><div class="ad">📁 ${esc(h.name)}<small>Son yedek: ${son ? esc(son) : "henüz yok"}</small></div></div>
    <div class="soluk" style="margin:8px 0">Program bu bilgisayarda her açıldığında yedek alır; açılmayan günlerin klasörleri de oluşturulur. Klasörü Google Drive / OneDrive içinde seçerseniz yedekler buluta da gider.</div>`
    : '<div class="soluk" style="margin-bottom:8px">Yedeklerin kaydedileceği klasörü seçin. Her ay ve her gün için ayrı klasör açılır.</div>'}
  <div class="satir" style="margin:0"><button class="btn kucuk" onclick="Yedek.klasorSec()">📁 ${h ? "Klasörü değiştir" : "Yedek klasörü seç"}</button>${h ? '<button class="btn ikincil kucuk" onclick="Yedek.izinVerVeYedekle()">Şimdi yedek al</button>' : ""}${adminMi() ? '<button class="btn ikincil kucuk" onclick="Yedek.geriYukleSec()">↩ Geri yükle</button>' : ""}</div></div>`;
}

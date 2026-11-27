/* =====================================================
   NILUES – Dışa aktarma: maaş dökümü PDF, muhasebeci paketi Excel
   ===================================================== */
"use strict";

/* ---------- Maaş dökümü (PDF) ---------- */
async function pdfYukle() { if (!window.pdfMake) await scriptYukle("lib/pdfmake.min.js"); if (!window.pdfMake.vfs || !Object.keys(window.pdfMake.vfs).length) await scriptYukle("lib/vfs_fonts.js"); }
async function resimData(u) { const b = await (await fetch(u)).blob(); return new Promise(ok => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(b); }); }
const TLp = n => (Number(n) || 0).toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " TL";
const duzMetin = h => h.replace(/<br\s*\/?>/g, "\n").replace(/<[^>]+>/g, "").replace(/₺/g, "TL");
async function pdfOlustur(id) {
  const { p, h, o, pua, av } = window._aySonu[id];
  await pdfYukle();
  const logo = await resimData("amblem.png");
  const K = "#542b16", Y = "#23652f", A = "#ad761d", C = "#eadfcd";
  const [b, s] = ayAraligi(S.ay), gs = +s.slice(8);
  const gunler = Array.from({ length: gs }, (_, i) => S.ay + "-" + pad(i + 1));
  const pazar = [], tatilSatir = [], pt = p.tip === "parttime";
  const satirlar = gunler.map((t, i) => { const x = pua.find(y => y.tarih === t), d = new Date(t + "T12:00:00"); if (d.getDay() === 0) pazar.push(i + 1);
    const tt = tatil(t); if (tt) tatilSatir.push(i + 1);
    const dr = (x ? DURUM[x.durum] : "") + (tt ? (x ? " · " : "") + "Resmi tatil" : "");
    const r = [tarihTR(t), GUN_ADI[d.getDay()], { text: dr, color: x && x.durum === "gelmedi" ? "#b3412e" : x && x.durum === "hafta_tatili" ? "#8c7660" : x && x.durum !== "calisti" ? A : "#2e1a0b", bold: !!x && x.durum !== "calisti" }];
    if (pt) r.push(x && x.giris ? x.giris.slice(0, 5) : "", x && x.cikis ? x.cikis.slice(0, 5) : "", { text: x && Number(x.saat) ? sayi(x.saat) : "", alignment: "right" });
    r.push({ text: x && Number(x.mesai) ? sayi(x.mesai) : "", alignment: "right", color: A, bold: true }); return r; });
  const say = d => pua.filter(x => x.durum === d).length;
  const bilgi = (e, v) => ({ stack: [{ text: e, fontSize: 7.5, color: "#8c7660" }, { text: v, fontSize: 10.5, bold: true }] });
  const odenen = o ? Number(o.odenen) : h.odenecek;
  const dd = {
    pageSize: "A4", pageMargins: [36, 26, 36, 34],
    info: { title: `${p.ad} - ${ayAdi(S.ay)} puantaj ve ücret dökümü` },
    footer: (c, n) => ({ text: `Nilues Coffee · ${p.ad} · ${ayAdi(S.ay)} · Oluşturma ${tarihTR(bugun())} · Sayfa ${c}/${n}`, alignment: "center", fontSize: 7.5, color: "#8c7660", margin: [0, 14, 0, 0] }),
    defaultStyle: { font: "Roboto", fontSize: 8.5, color: "#2e1a0b" },
    content: [
      { columns: [{ image: logo, width: 30 }, { stack: [{ text: "NILUÈS COFFEE", fontSize: 15, bold: true, color: K, characterSpacing: 2 }, { text: "Aylık Puantaj ve Ücret Dökümü", fontSize: 9, color: "#8c7660" }], margin: [10, 3, 0, 0] }, { text: ayAdi(S.ay), alignment: "right", fontSize: 14, bold: true, color: Y, margin: [0, 8, 0, 0] }] },
      { canvas: [{ type: "line", x1: 0, y1: 0, x2: 523, y2: 0, lineWidth: 1.2, lineColor: A }], margin: [0, 8, 0, 10] },
      { columns: [bilgi("Personel", p.ad), bilgi("Çalışma tipi", p.tip === "aylik" ? "Aylık maaşlı" : "Part-time (saatlik)"), bilgi(p.tip === "aylik" ? "Aylık maaş" : "Saatlik ücret", TLp(p.tip === "aylik" ? p.aylik_maas : p.saatlik_ucret)), bilgi("Mesai saat ücreti", TLp(mesaiUcreti(p).u))], margin: [0, 0, 0, 10] },
      { table: { headerRows: 1, widths: pt ? [56, 62, 56, 44, 44, "*", "*"] : [70, 90, 90, "*"],
          body: [(pt ? ["Tarih", "Gün", "Durum", "Giriş", "Çıkış", { text: "Saat", alignment: "right" }, { text: "Fazla mesai", alignment: "right" }] : ["Tarih", "Gün", "Durum", { text: "Fazla mesai (saat)", alignment: "right" }]).map(x => typeof x === "string" ? { text: x, color: "#fff", bold: true } : { ...x, color: "#fff", bold: true }), ...satirlar,
          pt ? [{ text: "TOPLAM", bold: true, colSpan: 5 }, "", "", "", "", { text: sayi(topla(pua, "saat")) + " sa", bold: true, alignment: "right" }, { text: sayi(topla(pua, "mesai")) + " sa", bold: true, alignment: "right", color: A }]
             : [{ text: "TOPLAM", bold: true, colSpan: 3 }, "", "", { text: sayi(topla(pua, "mesai")) + " sa", bold: true, alignment: "right", color: A }]] },
        layout: { fillColor: i => i === 0 ? K : tatilSatir.includes(i) ? "#fbeee0" : pazar.includes(i) ? "#f7f1e7" : null, hLineWidth: (i, n) => i === 0 || i === 1 || i === n.table.body.length - 1 ? 0.8 : 0.4, hLineColor: () => C, vLineWidth: () => 0, paddingTop: () => 1.3, paddingBottom: () => 1.3 } },
      { columns: [
        { width: "45%", stack: [{ text: "Özet", bold: true, color: K, fontSize: 10, margin: [0, 0, 0, 4] },
          { table: { widths: ["*", "auto"], body: [["Çalıştığı gün", String(say("calisti"))], ["Hafta tatili", String(say("hafta_tatili"))], ["Yıllık izin", String(say("izinli"))], ["Raporlu", String(say("raporlu"))], ["Gelmediği gün", String(say("gelmedi"))], ...(pt ? [["Toplam saat", sayi(topla(pua, "saat")) + " sa"]] : []), ["Fazla mesai", sayi(topla(pua, "mesai")) + " sa"]] }, layout: { hLineWidth: (i) => i ? 0.4 : 0, hLineColor: () => C, vLineWidth: () => 0, paddingTop: () => 1.5, paddingBottom: () => 1.5 } }] },
        { width: "55%", stack: [{ text: "Ücret hesabı", bold: true, color: K, fontSize: 10, margin: [0, 0, 0, 4] }, { text: duzMetin(h.formul), lineHeight: 1.2 },
          ...(av.length ? [{ text: "Avanslar", bold: true, color: K, margin: [0, 6, 0, 2] }, ...av.map(a => ({ text: `${tarihTR(a.tarih)}  ${TLp(a.tutar)}${a.aciklama ? "  (" + a.aciklama + ")" : ""}` }))] : [])] }
      ], columnGap: 18, margin: [0, 8, 0, 0] },
      { table: { widths: ["*", "auto"], body: [[{ stack: [{ text: o ? "ÖDENEN TUTAR" : "ÖDENECEK TUTAR", bold: true, fontSize: 11 }, { text: o ? `Ödeme tarihi: ${tarihTR(o.odeme_tarihi)}` : "Henüz ödenmedi", fontSize: 8 }], color: "#fff", margin: [6, 4, 0, 4] }, { text: TLp(odenen), bold: true, color: "#fff", fontSize: 15, margin: [0, 7, 6, 4] }]] }, layout: { fillColor: () => Y, hLineWidth: () => 0, vLineWidth: () => 0 }, margin: [0, 10, 0, 0] },
      { columns: [{ stack: [{ text: "Personel: " + p.ad, color: "#8c7660" }, { text: "İmza: ..............................", margin: [0, 10, 0, 0] }] }, { stack: [{ text: "İşveren: Nilues Coffee", color: "#8c7660" }, { text: "İmza: ..............................", margin: [0, 10, 0, 0] }], alignment: "right" }], margin: [0, 10, 0, 0], unbreakable: true }
    ]
  };
  const blob = await new Promise(ok => pdfMake.createPdf(dd).getBlob(ok));
  const ad = `Nilues_${p.ad.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ı/g, "i").replace(/[^\w]+/g, "_")}_${S.ay}.pdf`;
  return new File([blob], ad, { type: "application/pdf" });
}
async function pdfPencere(dosyalar, baslik, metin) {
  window._pdf = { dosyalar, metin };
  const paylas = navigator.canShare && navigator.canShare({ files: dosyalar });
  pencere(`<h2>${baslik}</h2>${dosyalar.map(f => `<div class="pkart"><div class="ad">${f.name.endsWith(".pdf") ? "📄" : "📊"} ${esc(f.name)}<small>${Math.round(f.size / 1024)} KB</small></div>${f.name.endsWith(".pdf") ? `<button class="btn ikincil kucuk" onclick="pdfAc('${esc(f.name)}')">Görüntüle</button>` : ""}</div>`).join("")}
  <div class="butonlar">${paylas ? '<button class="btn" onclick="pdfPaylas()">📤 Paylaş</button>' : ""}<button class="btn ${paylas ? "ikincil" : ""}" onclick="pdfIndir()">⬇ İndir</button><button class="btn ikincil" onclick="kapat()">Kapat</button></div>
  ${paylas ? '<div class="soluk" style="margin-top:8px">"Paylaş" ile WhatsApp, e-posta vb. üzerinden gönderebilirsiniz.</div>' : '<div class="soluk" style="margin-top:8px">İndirdiğiniz dosyayı WhatsApp veya e-postayla gönderebilirsiniz.</div>'}`);
}
async function maasPdf(id) {
  try { toast("PDF hazırlanıyor…"); const f = await pdfOlustur(id), p = window._aySonu[id].p; pdfPencere([f], `${esc(p.ad)} – ${ayAdi(S.ay)}`, `${p.ad} – ${ayAdi(S.ay)} puantaj ve ücret dökümü`); } catch (e) { hata(e); }
}
async function maasPdfHepsi() {
  try { toast("PDF'ler hazırlanıyor…"); const l = []; for (const id of Object.keys(window._aySonu)) l.push(await pdfOlustur(id)); pdfPencere(l, `${ayAdi(S.ay)} – ${l.length} personel`, `${ayAdi(S.ay)} puantaj ve ücret dökümleri`); } catch (e) { hata(e); }
}
async function pdfPaylas() { try { await navigator.share({ files: window._pdf.dosyalar, title: window._pdf.metin, text: window._pdf.metin }); } catch (e) { if (e.name !== "AbortError") hata(e); } }
function pdfIndir() { window._pdf.dosyalar.forEach((f, i) => setTimeout(() => { const a = document.createElement("a"); a.href = URL.createObjectURL(f); a.download = f.name; document.body.appendChild(a); a.click(); a.remove(); }, i * 400)); }
function pdfAc(ad) { const f = window._pdf.dosyalar.find(x => x.name === ad); window.open(URL.createObjectURL(f), "_blank"); }

/* ---------- Muhasebeci paketi (Excel) ---------- */
const XLSX_TIP = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
// Seçili ayın muhasebe Excel'i (ekrandan paylaşım ve otomatik yedek kullanır)
async function muhasebeExcel(ay) {
    if (!window.XLSX) await scriptYukle("lib/xlsx.mini.min.js");
    const [b, s] = ayAraligi(ay);
    const [sat, gid, ted, per, pua, av, od, tod, ort, har] = await Promise.all([
      DB.liste("satislar", { kol: "tarih", bas: b, son: s, sira: "tarih" }), DB.liste("giderler", { kol: "tarih", bas: b, son: s, sira: "tarih" }),
      DB.liste("tedarikciler", { sira: "ad" }), DB.liste("personel", { sira: "ad" }), DB.liste("puantaj", { kol: "tarih", bas: b, son: s, sira: "tarih" }),
      DB.liste("avanslar", { kol: "tarih", bas: b, son: s, sira: "tarih" }), DB.liste("maas_odemeleri", { esit: { donem: ay } }),
      DB.liste("tedarikci_odemeleri", { sira: "tarih" }), DB.liste("ortaklar"), DB.liste("ortak_hareketleri", { kol: "tarih", bas: b, son: s, sira: "tarih" })]);
    const tAd = id => (ted.find(t => t.id == id) || {}).ad || "", pAd = id => (per.find(p => p.id == id) || {}).ad || "", oAd = id => (ort.find(o => o.id == id) || {}).ad || "";
    const n = x => Math.round((Number(x) || 0) * 100) / 100;
    const ciro = topla(sat, x => Number(x.nakit) + Number(x.kart)), gider = topla(gid, "tutar");
    const kat = {}; gid.forEach(g => kat[g.kategori] = (kat[g.kategori] || 0) + Number(g.tutar));
    const borc = await tedarikciBorclari();
    const ozet = [["NILUES COFFEE – Muhasebe paketi"], ["Dönem", ayAdi(ay)], ["Oluşturma", tarihTR(bugun())], [],
      ["Nakit satış", n(topla(sat, "nakit"))], ["Kartlı satış", n(topla(sat, "kart"))], ["TOPLAM CİRO", n(ciro)], [],
      ["GİDERLER (kategori)", ""], ...Object.entries(kat).sort((a, b) => b[1] - a[1]).map(([k, v]) => [k, n(v)]), ["TOPLAM GİDER", n(gider)], [],
      ["NET KÂR", n(ciro - gider)], [], ["Tedarikçilere kalan borç", n(Object.values(borc).reduce((a, x) => a + Math.max(0, x), 0))]];
    const satislar = [["Tarih", "Nakit", "Kart", "Toplam", "Not"], ...sat.map(x => [tarihTR(x.tarih), n(x.nakit), n(x.kart), n(Number(x.nakit) + Number(x.kart)), x.notlar || ""]), ["TOPLAM", n(topla(sat, "nakit")), n(topla(sat, "kart")), n(ciro), ""]];
    const giderler = [["Tarih", "Kategori", "Açıklama", "Tedarikçi", "Ödeme şekli", "Tutar", "Kaynak"], ...gid.map(g => [tarihTR(g.tarih), g.kategori, g.aciklama || "", tAd(g.tedarikci_id), g.odeme_sekli || "", n(g.tutar), g.kaynak ? { maas: "Maaş ödemesi", avans: "Avans", odeme: "Ödeme takvimi" }[g.kaynak] || g.kaynak : "Elle"]), ["TOPLAM", "", "", "", "", n(gider), ""]];
    const maas = [["Personel", "Tip", "Maaş / saat ücreti", "Çalıştı (gün)", "Hafta tatili", "Yıllık izin", "Raporlu", "Gelmedi", "Çalışılan saat", "Mesai (saat)", "Mesai tutarı", "Devamsızlık kesintisi", "Brüt hakediş", "Avans", "Ödenecek / ödenen", "Ödeme tarihi"]];
    per.filter(p => p.aktif || pua.some(x => x.personel_id == p.id) || av.some(x => x.personel_id == p.id)).forEach(p => {
      const pp = pua.filter(x => x.personel_id == p.id), h = maasHesap(p, pp, av.filter(x => x.personel_id == p.id)), o = od.find(x => x.personel_id == p.id), c = d => pp.filter(x => x.durum === d).length;
      maas.push([p.ad, p.tip === "aylik" ? "Aylık" : "Part-time", n(p.tip === "aylik" ? p.aylik_maas : p.saatlik_ucret), c("calisti"), c("hafta_tatili"), c("izinli"), c("raporlu"), c("gelmedi"), n(topla(pp, "saat")), n(topla(pp, "mesai")), n(h.mesai), n(h.kesinti), n(h.hakedis), n(h.avans), n(o ? o.odenen : h.odenecek), o ? tarihTR(o.odeme_tarihi) : "Ödenmedi"]);
    });
    const { gunler, satirlar } = await ptVeri(ay);
    const puantaj = [["Personel", "Tip", ...gunler.map(t => tarihTR(t).slice(0, 5) + (tatil(t) ? " (T)" : "")), "Çalıştı", "İzin/Rapor", "Gelmedi", "Saat", "Mesai"], ...satirlar.map(r => [r.p.ad, r.p.tip === "aylik" ? "Aylık" : "Part-time", ...r.hucre.map(h => h ? h.kod + (h.mesai ? ` +${sayi(h.mesai)}` : "") : ""), r.calisti, r.izin, r.gelmedi, n(r.saat), n(r.mesai)])];
    const avanslar = [["Tarih", "Personel", "Tutar", "Açıklama"], ...av.map(a => [tarihTR(a.tarih), pAd(a.personel_id), n(a.tutar), a.aciklama || ""]), ["TOPLAM", "", n(topla(av, "tutar")), ""]];
    const tedL = [["Tedarikçi", "Bu ay veresiye alım", "Bu ay ödeme", "Toplam kalan borç"], ...ted.map(t => [t.ad, n(topla(gid.filter(g => g.tedarikci_id == t.id && g.odeme_sekli === VERESIYE), "tutar")), n(topla(tod.filter(o => o.tedarikci_id == t.id && o.tarih >= b && o.tarih <= s), "tutar")), n(borc[t.id] || 0)])];
    const ortL = [["Tarih", "Ortak", "Hareket", "Tutar", "Açıklama"], ...har.map(x => [tarihTR(x.tarih), oAd(x.ortak_id), HAREKET[x.tip] || x.tip, n(x.tutar), x.aciklama || ""])];
    const wb = XLSX.utils.book_new();
    const ekle = (ad, aoa, gen) => { const ws = XLSX.utils.aoa_to_sheet(aoa); for (const k in ws) { if (k[0] === "!") continue; const v = ws[k].v; if (typeof v === "number" && (!Number.isInteger(v) || Math.abs(v) >= 100)) ws[k].z = "#,##0.00"; } ws["!cols"] = gen; XLSX.utils.book_append_sheet(wb, ws, ad); };
    ekle("Özet", ozet, [{ wch: 30 }, { wch: 16 }]);
    ekle("Satışlar", satislar, [{ wch: 12 }, { wch: 14 }, { wch: 14 }, { wch: 14 }, { wch: 30 }]);
    ekle("Giderler", giderler, [{ wch: 12 }, { wch: 20 }, { wch: 30 }, { wch: 20 }, { wch: 16 }, { wch: 14 }, { wch: 16 }]);
    ekle("Maaşlar", maas, maas[0].map((_, i) => ({ wch: i === 0 ? 20 : 13 })));
    ekle("Puantaj", puantaj, puantaj[0].map((_, i) => ({ wch: i === 0 ? 20 : i === 1 ? 10 : i < gunler.length + 2 ? 7 : 10 })));
    ekle("Avanslar", avanslar, [{ wch: 12 }, { wch: 20 }, { wch: 14 }, { wch: 30 }]);
    ekle("Tedarikçiler", tedL, [{ wch: 24 }, { wch: 18 }, { wch: 16 }, { wch: 18 }]);
    ekle("Ortak hareketleri", ortL, [{ wch: 12 }, { wch: 16 }, { wch: 24 }, { wch: 14 }, { wch: 30 }]);
    const veri = XLSX.write(wb, { bookType: "xlsx", type: "array" });
    return new File([veri], `Nilues_muhasebe_${ay}.xlsx`, { type: XLSX_TIP });
}
async function muhasebePaketi() {
  try { toast("Excel hazırlanıyor…"); const f = await muhasebeExcel(S.ay); pdfPencere([f], `Muhasebe paketi – ${ayAdi(S.ay)}`, `Nilues ${ayAdi(S.ay)} muhasebe paketi`); }
  catch (e) { hata(e); }
}

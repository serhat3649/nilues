/* =====================================================
   NILUES – Yardımcı fonksiyonlar ve sabitler
   ===================================================== */
"use strict";

const $ = s => document.querySelector(s);
const pad = n => String(n).padStart(2, "0");
const bugun = () => { const d = new Date(); return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); };
const buAy = () => bugun().slice(0, 7);
const TL = n => (Number(n) || 0).toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " ₺";
const sayi = n => (Number(n) || 0).toLocaleString("tr-TR", { maximumFractionDigits: 2 });
const tarihTR = d => d ? d.split("-").reverse().join(".") : "";
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const AYLAR = ["Ocak","Şubat","Mart","Nisan","Mayıs","Haziran","Temmuz","Ağustos","Eylül","Ekim","Kasım","Aralık"];
const ayAdi = m => { const [y, a] = m.split("-"); return AYLAR[+a - 1] + " " + y; };
function ayAraligi(m) { const [y, a] = m.split("-").map(Number); return [m + "-01", m + "-" + pad(new Date(y, a, 0).getDate())]; }
function ayKaydir(m, k) { let [y, a] = m.split("-").map(Number); a += k; while (a < 1) { a += 12; y--; } while (a > 12) { a -= 12; y++; } return y + "-" + pad(a); }
const sayiOku = x => { x = String(x ?? "").trim().replace(/\s|₺/g, ""); if (x.includes(",")) x = x.replace(/\./g, "").replace(",", "."); else if (/^\d{1,3}(\.\d{3})+$/.test(x)) x = x.replace(/\./g, ""); return Number(x) || 0; };
// Giriş: "Ayşe Yılmaz" → ayse.yilmaz@nilues.app (e-posta yazılırsa aynen kullanılır)
const GIRIS_ALANI = "@nilues.app";
function girisAdresi(metin) {
  metin = String(metin || "").trim();
  if (metin.includes("@")) return metin.toLowerCase();
  const tr = { ç: "c", ğ: "g", ı: "i", ö: "o", ş: "s", ü: "u", â: "a", î: "i", û: "u" };
  const ad = metin.toLocaleLowerCase("tr").replace(/[çğıöşüâîû]/g, c => tr[c]).replace(/[^a-z0-9 ]/g, "").trim().replace(/\s+/g, ".");
  return ad ? ad + GIRIS_ALANI : "";
}
const gercekEposta = e => !!e && !String(e).endsWith(GIRIS_ALANI);
const girisAdiGoster = e => gercekEposta(e) ? e : String(e || "").replace(GIRIS_ALANI, "").split(".").map(x => x.charAt(0).toLocaleUpperCase("tr") + x.slice(1)).join(" ");
const yuvarla = n => Math.round(n * 100) / 100;
const topla = (arr, f) => arr.reduce((s, x) => s + (Number(typeof f === "function" ? f(x) : x[f]) || 0), 0);
function saatHesapla(g, c) {
  if (!g || !c) return 0;
  const [gh, gm] = g.split(":").map(Number), [ch, cm] = c.split(":").map(Number);
  let dk = (ch * 60 + cm) - (gh * 60 + gm);
  if (dk < 0) dk += 24 * 60; // gece yarısını geçen vardiya
  return Math.round(dk / 60 * 100) / 100;
}
// Kütüphaneleri sadece gerektiğinde yükler (lib/ klasöründen)
function scriptYukle(src) { return new Promise((ok, red) => { const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = () => red(new Error("Modül yüklenemedi: " + src)); document.head.appendChild(s); }); }
function toast(m) { const t = $("#toast"); t.textContent = m; t.classList.add("goster"); clearTimeout(t._z); t._z = setTimeout(() => t.classList.remove("goster"), 2200); }
function hata(e) { console.error(e); toast("Hata: " + (e.message || e)); }

const GIDER_KATEGORI = ["Kira","Elektrik","Su","Doğalgaz","İnternet / Telefon","Malzeme / Hammadde","Ambalaj / Sarf","Maaş","Avans","Vergi / SGK","Bakım / Onarım","Muhasebe","Reklam","Diğer"];
const ODEME = ["Nakit","Kart","Havale / EFT","Veresiye (borç)"];
const DURUM = { calisti: "Çalıştı", hafta_tatili: "Hafta tatili", izinli: "Yıllık izin", raporlu: "Raporlu", gelmedi: "Gelmedi" };
const HAREKET = { kasadan_aldi: "Kasadan aldı", sermaye: "Sermaye koydu", masraf: "Kuruluş masrafı ödedi", geri_odeme: "Fazla koyduğunu geri aldı" };

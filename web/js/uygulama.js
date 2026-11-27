/* =====================================================
   NILUES – Uygulama iskeleti, menü ve başlatma
   ===================================================== */
"use strict";

const SEKMELER = [["bugun", "🏠", "Bugün", bugunGorunum], ["para", "💸", "Para", paraGorunum], ["rapor", "📊", "Rapor", raporGorunum], ["personel", "👥", "Personel", personelGorunum]];
function iskelet() {
  const r = Yetki.rol;
  const izinli = { mudur: ["bugun", "para", "rapor", "personel"], yonetici: ["bugun", "para", "rapor", "personel"], ortak: ["rapor", "personel"], personel: ["benim"] }[r] || [];
  S.sekme = izinli[0] || "ayarlar";
  const sek = [...SEKMELER, ["benim", "👤", "Benim", benimGorunum]].filter(([k]) => izinli.includes(k));
  $("#app").innerHTML = `${DB.mod === "demo" ? '<div class="demo-uyari">DEMO – veriler sadece bu cihazda</div>' : ""}
  <header><h1><img src="amblem.png" alt="">NILUÈS</h1><span class="rozet">${ROL_KISA[r] || r}</span><button onclick="S.sekme='ayarlar';ciz();scrollTo(0,0)" title="Ayarlar">⚙️</button></header>
  ${sek.length > 1 ? `<nav>${sek.map(([k, i, l]) => `<button data-s="${k}" onclick="S.sekme='${k}';ciz();scrollTo(0,0)"><span class="i">${i}</span><span>${l}</span></button>`).join("")}</nav>` : ""}<main id="icerik"></main>`;
  if (!izinli.length) $("#icerik").dataset.kapali = "1";
}
async function ciz() {
  _k.length = 0;
  if (!S.ekTatil) S.ekTatil = await DB.liste("tatiller").catch(() => []);
  document.querySelectorAll("nav button").forEach(b => b.classList.toggle("aktif", b.dataset.s === S.sekme));
  if ($("#icerik").dataset.kapali) { $("#icerik").innerHTML = `<div class="kart"><h3>${Yetki.rol === "pasif" ? "Hesabınız pasif" : "Hesabınız onay bekliyor"}</h3><div class="soluk">${Yetki.rol === "pasif" ? "Bu hesapla giriş kapatılmış." : "Müdür hesabınıza rol verdiğinde programı kullanabileceksiniz."}</div><button class="btn ikincil" style="margin-top:10px" onclick="Yetki.cikis()">Çıkış yap</button></div>`; return; }
  const f = S.sekme === "ayarlar" ? ayarlarGorunum : S.sekme === "benim" ? benimGorunum : SEKMELER.find(x => x[0] === S.sekme)[3];
  try { $("#icerik").innerHTML = await f(); const bt = document.querySelector(".pt-ay th.bugun"), kp = document.querySelector(".pt-ay-kap"); if (bt && kp) kp.scrollLeft = Math.max(0, bt.offsetLeft - kp.clientWidth + 160); } catch (e) { $("#icerik").innerHTML = `<div class="kart eksi">Veri yüklenemedi: ${esc(e.message || e)}</div>`; console.error(e); }
}
function girisEkrani() {
  $("#app").innerHTML = `<form class="giris" id="gf"><h1><img src="logo.png" alt="Nilues Coffee"></h1><p>Yönetim programı</p>
  <div class="alan"><label>Ad soyad veya e-posta</label><input name="e" type="text" required autocomplete="username" autocapitalize="words" placeholder="Ör. Ayşe Yılmaz"></div>
  <div class="alan"><label>Şifre</label><input name="s" type="password" required autocomplete="current-password"></div>
  <button class="btn" style="width:100%;margin-top:8px">Giriş yap</button><div style="text-align:center;margin-top:12px"><a href="#" onclick="sifremiUnuttum();return false" style="color:var(--a);font-size:14px">Şifremi unuttum</a>${window.niluesMasaustu ? ' · <a href="#" onclick="baglantiForm();return false" style="color:var(--soluk);font-size:14px">Bağlantı ayarları</a>' : ""}</div></form>`;
  $("#gf").onsubmit = async e => { e.preventDefault(); const f = new FormData(e.target); try { await Yetki.giris(f.get("e"), f.get("s")); iskelet(); await ciz(); Yedek.otomatik(); } catch (er) { hata(er); } };
}
(async () => {
  try {
    await DB.baslat();
    const kurtarma = /type=recovery/.test(location.hash);
    if (DB.sb) DB.sb.auth.onAuthStateChange(ev => { if (ev === "PASSWORD_RECOVERY") setTimeout(() => sifreDegistirForm(true), 300); });
    if (await Yetki.baslat()) { iskelet(); await ciz(); if (kurtarma) setTimeout(() => sifreDegistirForm(true), 300); Yedek.otomatik(); } else girisEkrani();
  } catch (e) { $("#app").innerHTML = `<div class="giris"><h1><img src="logo.png" alt="Nilues"></h1><p class="eksi">${esc(e.message || e)}</p></div>`; }
  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) navigator.serviceWorker.register("sw.js").catch(() => {});
})();

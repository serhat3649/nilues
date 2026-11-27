/* =====================================================
   NILUES – Ayarlar: hesap, kullanıcılar, şifre
   ===================================================== */
"use strict";

async function ayarlarGorunum() {
  const p = Yetki.profil || {};
  let h = `<div class="kart"><h3>Hesabım</h3><div class="pkart"><div class="ad">${esc(p.isim || girisAdiGoster(p.ad))}<small>Giriş: ${esc(girisAdiGoster(p.ad))} · ${ROL_KISA[Yetki.rol] || Yetki.rol}</small></div></div>
  <div class="satir" style="margin:8px 0 0"><button class="btn ikincil kucuk" onclick="sifreDegistirForm()">🔑 Şifremi değiştir</button><span class="bos"></span><button class="btn ikincil kucuk" onclick="Yetki.cikis()">${DB.mod === "demo" ? "Rol değiştir" : "Çıkış yap"}</button></div></div>`;
  if (window.niluesMasaustu) h += `<div class="soluk" style="margin:-4px 0 12px;text-align:right">Nilues programı sürüm ${esc(await window.niluesMasaustu.surum())} · güncellemeler otomatik</div>`;
  h += await yedekKarti();
  if (window.niluesMasaustu && (DB.mod === "demo" || adminMi())) h += `<div class="kart"><h3>🔌 Veritabanı bağlantısı</h3><div class="soluk" style="margin-bottom:8px">${DB.mod === "demo" ? "Program şu an DEMO modunda. Supabase bilgilerini girince ortak veritabanına bağlanır." : "Program Supabase veritabanına bağlı."}</div><button class="btn ikincil kucuk" onclick="baglantiForm()">Bağlantı ayarları</button></div>`;
  if (adminMi()) {
    const [pr, per] = await Promise.all([DB.liste("profiles"), DB.liste("personel", { sira: "ad" })]);
    const pAd = id => (per.find(x => x.id == id) || {}).ad || "";
    const sira = ["beklemede", "mudur", "yonetici", "ortak", "personel", "pasif"];
    pr.sort((a, b) => sira.indexOf(a.rol) - sira.indexOf(b.rol) || String(a.isim || a.ad).localeCompare(String(b.isim || b.ad)));
    h += `<div class="kart"><div class="satir" style="margin:0 0 6px"><h3 style="margin:0;flex:1">Kullanıcılar (${pr.length})</h3><button class="btn kucuk" onclick="kullaniciForm()">+ Kullanıcı</button></div>
    ${pr.map(u => `<div class="pkart" ${tikla(u.id !== Yetki.kullanici.id, `kullaniciForm(${ref(u)})`)}><div class="ad">${esc(u.isim || girisAdiGoster(u.ad))}${u.id === Yetki.kullanici.id ? " (siz)" : ""}<small>Giriş: ${esc(girisAdiGoster(u.ad))}${u.rol === "personel" && u.personel_id ? " · " + esc(pAd(u.personel_id)) : ""}</small></div><span class="etiket ${u.rol === "beklemede" ? "oto" : u.rol === "pasif" ? "pasif" : ""}">${ROL_KISA[u.rol] || u.rol}</span></div>`).join("")}
    <div class="soluk" style="margin-top:8px">Rolü değiştirmek için kullanıcıya dokunun. "Onay bekliyor" hesaplar hiçbir veriyi göremez; rol verilince açılır. Bir kişinin erişimini kapatmak için rolünü "Pasif" yapın.</div></div>
    <div class="kart"><h3>Roller</h3>${Object.entries(ROLLER).filter(([k]) => k !== "beklemede").map(([k, l]) => `<div class="bar"><span style="width:90px">${ROL_KISA[k]}</span><span class="soluk">${{ mudur: "Her şey + kullanıcı yönetimi", yonetici: "Bütün kayıtları girer/düzenler", ortak: "Rapor ve personeli görür, değiştiremez", personel: "Sadece kendi vardiya, puantaj ve maaşını görür", pasif: "Giriş yapamaz" }[k]}</span></div>`).join("")}</div>`;
  }
  return h;
}
async function kullaniciForm(u) {
  const per = (await DB.liste("personel", { sira: "ad" })).filter(p => p.aktif || (u && p.id == u.personel_id));
  const alanlar = [
    { k: "isim", etiket: u ? "Ad soyad" : "Ad soyad (giriş adı olur)", zorunlu: true, odak: !u },
    ...(u ? [] : [{ k: "sifre", etiket: "Geçici şifre (en az 6 karakter)", tip: "text", zorunlu: true }, { k: "email", etiket: "E-posta (isteğe bağlı – şifremi unuttum için)", tip: "email" }]),
    { k: "rol", etiket: "Rol", tip: "secim", secenek: Object.entries(ROLLER).filter(([k]) => u || k !== "beklemede" && k !== "pasif") },
    { k: "personel_id", etiket: "Personel kaydı (rol Personel ise)", tip: "secim", secenek: [["", "— Yok —"], ...per.map(p => [p.id, p.ad])], bosNull: true }
  ];
  form(u ? esc(u.isim || girisAdiGoster(u.ad)) : "Yeni kullanıcı", alanlar, u ? { ...u } : { rol: "ortak" }, async v => {
    if (v.rol === "personel" && !v.personel_id) throw new Error("Personel rolü için personel kaydı seçin");
    const deg = { isim: v.isim.trim(), rol: v.rol, personel_id: v.personel_id ? Number(v.personel_id) : null };
    if (u) return DB.guncelle("profiles", u.id, deg);
    const adres = girisAdresi(v.email || v.isim);
    if (!adres) throw new Error("Geçerli bir ad soyad girin");
    const id = await DB.kullaniciOlustur(adres, v.sifre);
    await DB.guncelle("profiles", id, deg);
    setTimeout(() => girisBilgisiGoster("Kullanıcı oluşturuldu", gercekEposta(adres) ? adres : v.isim.trim(), v.sifre, ROL_KISA[v.rol]), 300);
  });
  const rs = $('#frm [name="rol"]'), ps = $('#frm [name="personel_id"]').parentNode;
  const g = () => ps.style.display = rs.value === "personel" ? "" : "none"; rs.onchange = g; g();
  if (u) $("#frm .butonlar").insertAdjacentHTML("afterbegin", `<button type="button" class="btn ikincil" onclick="sifreVerForm(${ref(u)})">🔑 Yeni şifre ver</button><span class="bos"></span>`);
}
function sifreVerForm(u) {
  const giris = gercekEposta(u.ad) ? u.ad : (u.isim || girisAdiGoster(u.ad));
  form(`${esc(u.isim || giris)} – yeni şifre`, [{ k: "sifre", etiket: "Yeni şifre (en az 6 karakter)", tip: "text", zorunlu: true, odak: true }], null, async v => {
    if (v.sifre.length < 6) throw new Error("Şifre en az 6 karakter olmalı");
    await DB.sifreVer(u.id, v.sifre);
    setTimeout(() => girisBilgisiGoster("Yeni şifre verildi", giris, v.sifre), 300);
  });
}
function girisBilgisiGoster(baslik, giris, sifre, rol) {
  const metin = `Nilues giriş\nAd soyad / e-posta: ${giris}\nŞifre: ${sifre}`;
  window._girisMetni = metin;
  pencere(`<h2>${baslik}</h2><div class="formul">Giriş: <b>${esc(giris)}</b><br>Şifre: <b>${esc(sifre)}</b>${rol ? `<br>Rol: ${rol}` : ""}</div>
  <div class="soluk">Bu bilgileri kişiye iletin. Giriş ekranında adını soyadını yazması yeterli. Kendi şifresini ⚙️ Ayarlar > Şifremi değiştir'den belirleyebilir.</div>
  <div class="butonlar"><button class="btn ikincil" onclick="navigator.clipboard && navigator.clipboard.writeText(window._girisMetni); toast('Kopyalandı')">Kopyala</button><button class="btn" onclick="kapat()">Tamam</button></div>`);
}
function sifreDegistirForm(kurtarma) {
  pencere(`<h2>${kurtarma ? "Yeni şifre belirleyin" : "Şifremi değiştir"}</h2><form id="sf"><div class="alan"><label>Yeni şifre (en az 6 karakter)</label><input name="s1" type="password" minlength="6" required autocomplete="new-password"></div><div class="alan"><label>Yeni şifre (tekrar)</label><input name="s2" type="password" required autocomplete="new-password"></div><div class="butonlar"><button type="button" class="btn ikincil" onclick="kapat()">Vazgeç</button><button class="btn">Kaydet</button></div></form>`);
  $("#sf").onsubmit = async e => {
    e.preventDefault(); const f = new FormData(e.target);
    if (f.get("s1") !== f.get("s2")) return toast("Şifreler aynı değil");
    try {
      if (DB.mod === "demo") { kapat(); return toast("Demo modunda şifre yok"); }
      const { error } = await DB.sb.auth.updateUser({ password: f.get("s1") }); if (error) throw error;
      kapat(); toast("Şifre değiştirildi ✓");
      if (kurtarma) { history.replaceState(null, "", location.pathname); await Yetki.rolYukle(); iskelet(); ciz(); }
    } catch (er) { hata(er); }
  };
}
function sifremiUnuttum() {
  pencere(`<h2>Şifremi unuttum</h2><form id="uf"><div class="alan"><label>E-posta adresiniz</label><input name="e" type="email" required value="${esc(gercekEposta(($('#gf [name="e"]') || {}).value) ? $('#gf [name="e"]').value : "")}"></div><div class="soluk">Bu adrese şifre sıfırlama bağlantısı gönderilecek. Hesabınızda e-posta yoksa yeni şifreyi müdürden isteyin.</div><div class="butonlar"><button type="button" class="btn ikincil" onclick="kapat()">Vazgeç</button><button class="btn">Gönder</button></div></form>`);
  $("#uf").onsubmit = async e => {
    e.preventDefault(); const m = new FormData(e.target).get("e");
    try {
      if (DB.mod === "demo") { kapat(); return toast("Demo modunda e-posta gönderilmez"); }
      const { error } = await DB.sb.auth.resetPasswordForEmail(m, location.protocol.startsWith("http") ? { redirectTo: location.origin + location.pathname } : {}); if (error) throw error;
      kapat(); toast("Sıfırlama bağlantısı gönderildi – e-postanızı kontrol edin");
    } catch (er) { hata(er); }
  };
}

/* ---------- Masaüstü programı: veritabanı bağlantısı ---------- */
async function baglantiForm() {
  const b = (await window.niluesMasaustu.baglantiOku()) || window.NILUES_CONFIG || {};
  form("Veritabanı bağlantısı", [
    { k: "supabaseUrl", etiket: "Supabase Project URL (ör. https://abcd.supabase.co)" },
    { k: "supabaseKey", etiket: "anon public anahtarı", tip: "metin" }
  ], b, async v => {
    await window.niluesMasaustu.baglantiKaydet(v.supabaseUrl && v.supabaseKey ? v : null);
    setTimeout(() => location.reload(), 400);
  });
  $("#frm").insertAdjacentHTML("afterbegin", '<div class="soluk" style="margin-bottom:10px">Supabase > Project Settings > API sayfasından kopyalayın. İkisini de boş bırakıp kaydederseniz program DEMO moduna döner.</div>');
}

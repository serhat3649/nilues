/* =====================================================
   NILUES – Veri katmanı (Supabase / demo) ve giriş-yetki
   ===================================================== */
"use strict";

/* ---------- Veri katmanı ---------- */
const DB = {
  mod: "demo", sb: null,
  async baslat() {
    const c = window.NILUES_CONFIG || {};
    if (c.supabaseUrl && c.supabaseKey) {
      await scriptYukle("lib/supabase.min.js");
      this.sb = window.supabase.createClient(c.supabaseUrl, c.supabaseKey);
      this.mod = "bulut";
    }
  },
  _demo() { try { return JSON.parse(localStorage.getItem("nilues_demo")) || { seq: 0 }; } catch { return { seq: 0 }; } },
  _kaydet(d) { localStorage.setItem("nilues_demo", JSON.stringify(d)); },
  async liste(tablo, o = {}) {
    if (this.mod === "demo") {
      let r = (this._demo()[tablo] || []).slice();
      if (o.kol && o.bas) r = r.filter(x => x[o.kol] >= o.bas);
      if (o.kol && o.son) r = r.filter(x => x[o.kol] <= o.son);
      if (o.esit) for (const k in o.esit) r = r.filter(x => x[k] == o.esit[k]);
      const s = o.sira || "id", art = o.artan !== false ? 1 : -1;
      r.sort((a, b) => (a[s] > b[s] ? 1 : a[s] < b[s] ? -1 : a.id - b.id) * art);
      return r;
    }
    let hepsi = [], sayfa = 0;
    for (;;) {
      let q = this.sb.from(tablo).select("*");
      if (o.kol && o.bas) q = q.gte(o.kol, o.bas);
      if (o.kol && o.son) q = q.lte(o.kol, o.son);
      if (o.esit) for (const k in o.esit) q = q.eq(k, o.esit[k]);
      q = q.order(o.sira || "id", { ascending: o.artan !== false }).order("id").range(sayfa * 1000, sayfa * 1000 + 999);
      const { data, error } = await q;
      if (error) throw error;
      hepsi = hepsi.concat(data);
      if (data.length < 1000) break;
      sayfa++;
    }
    return hepsi;
  },
  async ekle(tablo, satir) {
    if (this.mod === "demo") { const d = this._demo(); d[tablo] = d[tablo] || []; const y = { ...satir, id: ++d.seq }; d[tablo].push(y); this._kaydet(d); return y; }
    const { data, error } = await this.sb.from(tablo).insert(satir).select().single();
    if (error) throw error; return data;
  },
  async guncelle(tablo, id, deg) {
    if (this.mod === "demo") { const d = this._demo(); const x = (d[tablo] || []).find(r => r.id == id); Object.assign(x, deg); this._kaydet(d); return x; }
    const { data, error } = await this.sb.from(tablo).update(deg).eq("id", id).select().single();
    if (error) throw error; return data;
  },
  async sil(tablo, id) {
    if (this.mod === "demo") { const d = this._demo(); d[tablo] = (d[tablo] || []).filter(r => r.id != id); this._kaydet(d); return; }
    const { error } = await this.sb.from(tablo).delete().eq("id", id);
    if (error) throw error;
  },
  async kullaniciOlustur(email, sifre) {
    if (this.mod === "demo") { const id = "demo-" + Date.now(); const d = this._demo(); d.profiles = d.profiles || []; if (d.profiles.some(p => p.ad === email)) throw new Error("Bu isim / e-posta zaten kayıtlı"); d.profiles.push({ id, ad: email, rol: "beklemede", personel_id: null }); this._kaydet(d); return id; }
    const c = window.NILUES_CONFIG;
    const gecici = window.supabase.createClient(c.supabaseUrl, c.supabaseKey, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: "nilues-gecici" } });
    const { data, error } = await gecici.auth.signUp({ email, password: sifre });
    if (error) throw new Error(/registered|exists/i.test(error.message) ? "Bu isim / e-posta zaten kayıtlı" : /password/i.test(error.message) ? "Şifre en az 6 karakter olmalı" : error.message);
    if (!data.user || (data.user.identities && !data.user.identities.length)) throw new Error("Bu isim / e-posta zaten kayıtlı");
    return data.user.id;
  },
  // Müdür başka bir kullanıcıya yeni şifre verir (veritabanındaki kullanici_sifre_ver fonksiyonu)
  async sifreVer(id, sifre) {
    if (this.mod === "demo") return;
    const { error } = await this.sb.rpc("kullanici_sifre_ver", { hedef: id, yeni: sifre });
    if (error) throw new Error(/yetki/i.test(error.message) ? "Bu işlem için müdür yetkisi gerekir" : error.message);
  },
  async dosyaYukle(yol, dosya) {
    if (this.mod === "demo") {
      const url = await new Promise((ok, red) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = red; r.readAsDataURL(dosya); });
      try { localStorage.setItem("nilues_dosya_" + yol, url); } catch { throw new Error("Demo hafızası doldu"); }
      return;
    }
    const { error } = await this.sb.storage.from("belgeler").upload(yol, dosya, { contentType: dosya.type });
    if (error) throw error;
  },
  async dosyaUrl(yol) {
    if (this.mod === "demo") { const d = localStorage.getItem("nilues_dosya_" + yol); if (!d) throw new Error("Dosya bulunamadı"); return URL.createObjectURL(await (await fetch(d)).blob()); }
    const { data, error } = await this.sb.storage.from("belgeler").createSignedUrl(yol, 600);
    if (error) throw error; return data.signedUrl;
  },
  async dosyaSil(yol) {
    if (this.mod === "demo") { localStorage.removeItem("nilues_dosya_" + yol); return; }
    const { error } = await this.sb.storage.from("belgeler").remove([yol]);
    if (error) throw error;
  },
  async upsert(tablo, satir, anahtarlar) {
    if (this.mod === "demo") {
      const d = this._demo(); d[tablo] = d[tablo] || [];
      const x = d[tablo].find(r => anahtarlar.every(k => r[k] == satir[k]));
      if (x) { Object.assign(x, satir); this._kaydet(d); return x; }
      const y = { ...satir, id: ++d.seq }; d[tablo].push(y); this._kaydet(d); return y;
    }
    const { data, error } = await this.sb.from(tablo).upsert(satir, { onConflict: anahtarlar.join(",") }).select().single();
    if (error) throw error; return data;
  }
};

/* ---------- Giriş ve yetki ---------- */
const ROLLER = { mudur: "Müdür (tam yetki)", yonetici: "Yönetici (düzenleme)", ortak: "Ortak (görüntüleme)", personel: "Personel (kendi bilgileri)", beklemede: "Onay bekliyor", pasif: "Pasif (giriş kapalı)" };
const ROL_KISA = { mudur: "Müdür", yonetici: "Yönetici", ortak: "Ortak", personel: "Personel", beklemede: "Onay bekliyor", pasif: "Pasif" };
const Yetki = {
  kullanici: null, rol: "ortak", profil: {},
  async baslat() {
    if (DB.mod === "demo") {
      let pr = await DB.liste("profiles");
      if (!pr.length) { for (const [id, ad, isim, rol] of [["demo-mudur", "mudur@nilues.com", "Müdür", "mudur"], ["demo-ortak", "ortak@nilues.com", "Ortak", "ortak"]]) { const d = DB._demo(); d.profiles = d.profiles || []; d.profiles.push({ id, ad, isim, rol, personel_id: null }); DB._kaydet(d); } pr = await DB.liste("profiles"); }
      this.rol = localStorage.getItem("nilues_demo_rol") || "mudur";
      let p = pr.find(x => x.rol === this.rol);
      if (this.rol === "personel" && !p) { const per = (await DB.liste("personel")).find(x => x.aktif); p = { id: "demo-personel", ad: "personel@nilues.com", isim: per ? per.ad : "Personel", rol: "personel", personel_id: per ? per.id : null }; }
      this.profil = p || { isim: ROL_KISA[this.rol] }; this.kullanici = { id: this.profil.id, email: this.profil.ad };
      return true;
    }
    const { data } = await DB.sb.auth.getSession();
    if (data.session) { this.kullanici = data.session.user; await this.rolYukle(); return true; }
    return false;
  },
  async rolYukle() {
    const { data } = await DB.sb.from("profiles").select("*").eq("id", this.kullanici.id).maybeSingle();
    this.profil = data || {}; this.rol = data?.rol || "beklemede";
  },
  async giris(ad, s) {
    const { data, error } = await DB.sb.auth.signInWithPassword({ email: girisAdresi(ad), password: s });
    if (error) throw new Error("Ad soyad / e-posta veya şifre hatalı");
    this.kullanici = data.user; await this.rolYukle();
  },
  async cikis() {
    if (DB.mod === "demo") { const sira = ["mudur", "yonetici", "ortak", "personel"]; localStorage.setItem("nilues_demo_rol", sira[(sira.indexOf(this.rol) + 1) % sira.length]); }
    else await DB.sb.auth.signOut();
    location.reload();
  }
};
const _k = []; const ref = o => "_k[" + (_k.push(o) - 1) + "]";
const yazabilir = () => Yetki.rol === "mudur" || Yetki.rol === "yonetici";
const adminMi = () => Yetki.rol === "mudur";

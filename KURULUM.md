# NILUES – Kurulum ve Kullanım

## Dosya yapısı
```
(web/ klasörü)
index.html          Sayfa iskeleti
config.js           Supabase bağlantı bilgileri (siz dolduracaksınız)
schema.sql          Veritabanı kurulumu (tek seferde, tekrar çalıştırılabilir)
manifest.json, sw.js, *.png   Telefona/bilgisayara uygulama olarak kurulum
css/nilues.css      Görünüm (renkler, yerleşim)
js/temel.js         Yardımcı fonksiyonlar ve sabitler
js/veri.js          Veritabanı bağlantısı, giriş ve yetki
js/arayuz.js        Form penceresi ve ortak parçalar
js/bugun.js         Bugün ekranı
js/para.js          Satışlar, giderler, tedarikçiler, ödeme takvimi
js/personel.js      Çalışanlar, vardiya, puantaj, izin & tatil, maaş, belgeler
js/rapor.js         Özet ve ortaklık
js/disa-aktar.js    Maaş dökümü PDF, muhasebeci paketi Excel
js/ayarlar.js       Hesap, kullanıcılar, şifre
js/yedek.js         Laptopa otomatik yedekleme ve geri yükleme
js/uygulama.js      Menü ve başlatma
lib/                Supabase, PDF ve Excel kütüphaneleri

masaustu/           Windows programı (Electron) – otomatik güncellemeli
```

## 1. Önce demo olarak deneyin
Klasörü bir sunucuya yükleyin ya da bilgisayarda `python -m http.server` ile açın.
`config.js` boşken program **DEMO** modunda açılır; veriler sadece o cihazda tutulur.
⚙️ Ayarlar > "Rol değiştir" ile müdür, yönetici, ortak ve personel ekranları denenebilir.

## 2. Supabase (ortak veritabanı, ücretsiz)
1. supabase.com'da hesap açın, **New project** oluşturun (bölge: Frankfurt).
2. **SQL Editor**'da `schema.sql` dosyasının tamamını yapıştırıp **Run** deyin.
3. **Authentication > Sign In / Providers > Email:** "Confirm email" seçeneğini **kapatın**.
4. **Authentication > URL Configuration:** "Site URL" kısmına programın yayın adresini yazın (şifre sıfırlama için).
5. **Authentication > Users > Add user** ile sadece **müdür** hesabını açın, sonra SQL Editor'da:
   ```sql
   update profiles set rol = 'mudur', isim = 'Adınız' where ad = 'mudur@eposta.com';
   ```
6. **Project Settings > API** sayfasındaki `Project URL` ve `anon public` anahtarını `config.js`'e yazın.
7. Diğer herkes program içinden açılır: **⚙️ Ayarlar > + Kullanıcı**.

## Giriş
- Giriş ekranında **ad soyad** (ör. Ayşe Yılmaz) ya da **e-posta** yazılır. Büyük/küçük harf ve Türkçe karakter fark etmez.
- Kullanıcı açarken e-posta isteğe bağlıdır. E-postası olan "Şifremi unuttum" ile şifresini kendisi yeniler.
- E-postası olmayanlara müdür yeni şifre verir: ⚙️ Ayarlar > kullanıcıya dokun > 🔑 Yeni şifre ver.
- Aynı ad soyadla ikinci kullanıcı açılamaz (ör. "Ayşe Yılmaz 2" yazılır).
- Müdür hesabını gerçek e-postayla açın; müdür kendi şifresini her zaman sıfırlayabilsin.

## 3. Yayınlama ve güncelleme (GitHub, otomatik)
- Kod GitHub'daki **serhat3649/nilues** deposundadır. `main` dalına her gönderimde:
  - `web/` → **GitHub Pages** (telefon/tablet adresi: `https://serhat3649.github.io/nilues/`)
  - Windows programı derlenir → **Releases** (`Nilues-Kurulum-1.0.<no>.exe`)
- İlk seferde bir kez: depoda **Settings > Pages > Source: GitHub Actions** seçilir.
- Laptoptaki program açılışta yeni sürümü kendisi indirir, "Şimdi yeniden başlat" diye sorar.

## 4. Cihazlara kurma
- **Laptop (Windows):** GitHub > Releases'teki en son `Nilues-Kurulum-….exe` indirilip çalıştırılır → masaüstüne **Nilues** simgesi gelir. Tarayıcı gerekmez.
  - İlk açılışta ⚙️ Ayarlar > 🔌 **Bağlantı ayarları**'na Supabase adresi ve anahtarı yapıştırılır (giriş ekranında da bağlantı vardır).
  - Yedekler kendiliğinden **Belgeler\Nilues Yedek** klasörüne alınır; izin sorulmaz.
  - Windows ilk çalıştırmada "Windows bilgisayarınızı korudu" diyebilir: **Ek bilgi > Yine de çalıştır**.
- **Android (Chrome):** menü > "Ana ekrana ekle" / "Uygulamayı yükle"
- **iPhone (Safari):** Paylaş > "Ana Ekrana Ekle"
- **Windows (Chrome / Edge):** adres çubuğundaki "Uygulamayı yükle" simgesi

## Yedekleme (laptop)
1. Laptopta **Nilues programı** kurulur; yedek klasörü kendiliğinden `Belgeler\Nilues Yedek` olur (⚙️ Ayarlar'dan değiştirilebilir; Google Drive / OneDrive klasörü seçilirse yedekler buluta da gider).
2. Program laptopta her açıldığında kendiliğinden yedek alır. Birkaç gün açılmasa bile, açıldığı gün aradaki günlerin klasörleri de oluşturulur.

```
Nilues Yedek\
  2026-11 Kasım\
    Nilues_muhasebe_2026-11.xlsx          ayın muhasebe paketi
    2026-11-26\
      Nilues_gun_2026-11-26.xlsx           o günün satış, gider, puantaj, vardiya, ödemeleri
      Nilues_gun_2026-11-26.json
      Nilues_tam_yedek_2026-11-26.json     bütün veriler (geri yükleme için)
  Belgeler\Ayşe Yılmaz\...                personel belgeleri (sadece yeniler kopyalanır)
```
- **Geri yükleme:** ⚙️ Ayarlar > ↩ Geri yükle > gün klasöründeki `Nilues_tam_yedek_...json` dosyası seçilir (sadece müdür).
- Telefon/tablette klasöre yedek yoktur; oradan "Tam yedeği indir" kullanılabilir. (Tarayıcıdan Chrome/Edge ile açılırsa klasör seçerek de yedek alınabilir.)

## Roller
| Rol | Yetki |
|---|---|
| Müdür | Her şey + kullanıcı yönetimi |
| Yönetici | Bütün kayıtları girer/düzenler |
| Ortak | Rapor ve personeli görür, değiştiremez |
| Personel | Sadece kendi vardiya, puantaj, maaş ve iznini görür |
| Onay bekliyor | Hiçbir veriyi göremez (dışarıdan açılan hesaplar) |
| Pasif | Giriş kapalı |

Yetkiler veritabanında da tanımlıdır; ekran atlatılsa bile yetkisiz kayıt yapılamaz.

## Ekranlar
- **🏠 Bugün** (müdür/yönetici): satış, kim çalıştı (vardiyadan otomatik dolar), fazla mesai, hızlı gider, uyarılar. Geçmiş gün için ‹ ›.
- **💸 Para:** Satışlar · Giderler · Ödemeler (takvim) · Tedarikçiler (veresiye borç)
- **📊 Rapor:** Özet (+ 📊 Muhasebeci paketi Excel) · Ortaklık
- **👥 Personel:** Çalışanlar (belgeler) · Vardiya · Puantaj (günlük/aylık tablo) · İzin & tatil · Maaş & avans (📄 PDF döküm)
- **⚙️ Ayarlar:** şifre değiştirme, kullanıcılar ve roller

## Hesap kuralları
- **Puantaj durumları:** Çalıştı · Hafta tatili · Yıllık izin · Raporlu · Gelmedi
- **Aylık maaşlı:** Ödenecek = Maaş − (Gelmedi gün × Maaş ÷ 30) + Mesai − Avans
  (Hafta tatili, yıllık izin ve raporlu günlerde kesinti yapılmaz.)
- **Part-time:** Ödenecek = Toplam saat × Saatlik ücret + Mesai − Avans
- **Fazla mesai saat ücreti:** aylık maaşlıda Maaş ÷ 225 × 1,5; part-time'da Saatlik ücret × 1,5
  (Çalışan kartında elle farklı ücret girilebilir.)
- **Yıllık izin:** 1–5 yıl 14 gün, 5–15 yıl 20 gün, 15+ yıl 26 gün. Sadece "Yıllık izin" günleri düşülür.
- **Resmi tatiller:** takvimde ve puantajda işaretlenir; ek ücret hesaplanmaz. 2028 ve sonrası bayramlar "+ Tatil ekle" ile girilir.
- **Tedarikçi borcu:** Veresiye alımlar − Tedarikçiye ödemeler
- **Ortaklık (eşit paylı):** Payına düşen = Toplam konulan ÷ Ortak sayısı; Kalan alacak = Koyduğu − Payına düşen − Geri aldığı
- **Net kâr:** Ciro − Giderler (maaş, avans ve takvimden ödenenler gidere otomatik işlenir)

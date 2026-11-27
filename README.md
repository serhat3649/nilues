# Nilues Coffee – Yönetim programı

| Klasör | İçerik |
|---|---|
| `web/` | Program (telefon, tablet, tarayıcı). GitHub Pages'te yayınlanır. |
| `masaustu/` | Windows programı kabuğu (Electron). Derlenince `web/` içine alınır. |
| `schema.sql` | Supabase veritabanı kurulumu |
| `KURULUM.md` | Kurulum ve kullanım kılavuzu |
| `.github/workflows/yayinla.yml` | Otomatik yayın |

## Güncelleme nasıl çalışır?
`main` dalına her gönderimde GitHub Actions:
1. `web/` klasörünü **GitHub Pages**'e yayınlar → telefon ve tabletler yeni sürümü açılışta alır.
2. Windows programını derler ve **Releases**'e `Nilues-Kurulum-1.0.<no>.exe` olarak koyar → laptoptaki program açılışta yeni sürümü indirir, "Şimdi yeniden başlat" diye sorar.

İlk kurulum: Releases sayfasındaki en son `Nilues-Kurulum-….exe` indirilip çalıştırılır. Sonrası otomatiktir.

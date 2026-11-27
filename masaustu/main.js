// NILUES masaüstü programı (Windows) – ana süreç
// Web uygulaması (../web) derlemede uygulama/ klasörüne kopyalanır.
const { app, BrowserWindow, protocol, net, ipcMain, dialog, shell } = require("electron");
const { autoUpdater } = require("electron-updater");
const path = require("path");
const fs = require("fs");
const { pathToFileURL } = require("url");

const UYGULAMA = path.join(__dirname, "uygulama");
protocol.registerSchemesAsPrivileged([{ scheme: "nilues", privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true } }]);

/* ---------- Ayarlar (yedek klasörü) ---------- */
const ayarDosyasi = () => path.join(app.getPath("userData"), "ayarlar.json");
const ayarOku = () => { try { return JSON.parse(fs.readFileSync(ayarDosyasi(), "utf8")); } catch { return {}; } };
const ayarYaz = a => fs.writeFileSync(ayarDosyasi(), JSON.stringify(a, null, 1));
const yedekKlasoru = () => ayarOku().yedekKlasoru || path.join(app.getPath("documents"), "Nilues Yedek");
const temiz = s => String(s).replace(/[\\/:*?"<>|]/g, "-");
function hedefYol(parcalar, ad) {
  const kok = path.resolve(yedekKlasoru());
  const p = path.resolve(kok, ...parcalar.map(temiz), ...(ad ? [temiz(ad)] : []));
  if (!p.startsWith(kok)) throw new Error("Geçersiz yol");
  return p;
}

/* ---------- Yedekleme için dosya işlemleri ---------- */
ipcMain.handle("yedek:bilgi", () => ({ yol: yedekKlasoru(), ad: path.basename(yedekKlasoru()) }));
ipcMain.handle("yedek:sec", async e => {
  const r = await dialog.showOpenDialog(BrowserWindow.fromWebContents(e.sender), { title: "Yedek klasörü seç", defaultPath: yedekKlasoru(), properties: ["openDirectory", "createDirectory"] });
  if (r.canceled || !r.filePaths[0]) return null;
  const a = ayarOku(); a.yedekKlasoru = r.filePaths[0]; ayarYaz(a);
  return { yol: a.yedekKlasoru, ad: path.basename(a.yedekKlasoru) };
});
ipcMain.handle("yedek:yaz", (e, parcalar, ad, veri) => {
  const p = hedefYol(parcalar, ad);
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, typeof veri === "string" ? veri : Buffer.from(veri));
  return true;
});
ipcMain.handle("yedek:var", (e, parcalar, ad) => fs.existsSync(hedefYol(parcalar, ad)));
/* ---------- Veritabanı bağlantısı (Supabase adresi ve anahtarı) ---------- */
ipcMain.handle("baglanti:oku", () => ayarOku().baglanti || null);
ipcMain.handle("baglanti:kaydet", (e, b) => { const a = ayarOku(); if (b && b.supabaseUrl && b.supabaseKey) a.baglanti = { supabaseUrl: String(b.supabaseUrl).trim(), supabaseKey: String(b.supabaseKey).trim() }; else delete a.baglanti; ayarYaz(a); return true; });
ipcMain.handle("uygulama:surum", () => app.getVersion());
ipcMain.handle("yedek:ac", () => { fs.mkdirSync(yedekKlasoru(), { recursive: true }); return shell.openPath(yedekKlasoru()); });

/* ---------- Pencere ---------- */
// config.js programın yanında (Nilues.exe ile aynı klasörde) varsa o kullanılır
function dosyaBul(istenen) {
  if (istenen === "/config.js") {
    for (const p of [path.join(path.dirname(process.execPath), "config.js"), path.join(app.getPath("userData"), "config.js")]) if (fs.existsSync(p)) return p;
  }
  const p = path.resolve(UYGULAMA, "." + istenen);
  return p.startsWith(UYGULAMA) ? p : null;
}
function pencereAc() {
  const w = new BrowserWindow({
    width: 1200, height: 820, minWidth: 380, minHeight: 500, title: "Nilues", backgroundColor: "#faf6ef",
    icon: path.join(UYGULAMA, "icon-512.png"), autoHideMenuBar: true,
    webPreferences: { preload: path.join(__dirname, "preload.js"), contextIsolation: true, nodeIntegration: false }
  });
  w.setMenuBarVisibility(false);
  w.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith("blob:") || url.startsWith("nilues:")) return { action: "allow", overrideBrowserWindowOptions: { autoHideMenuBar: true, icon: path.join(UYGULAMA, "icon-512.png") } };
    shell.openExternal(url); return { action: "deny" };
  });
  w.loadURL("nilues://app/index.html");
  guncellemeKontrol(w);
}

/* ---------- Otomatik güncelleme (GitHub Releases) ---------- */
// Yeni sürüm arka planda iner; hazır olunca sorar, "Sonra" denirse program kapanırken kurulur.
function guncellemeKontrol(w) {
  if (!app.isPackaged) return;
  autoUpdater.autoDownload = true;
  autoUpdater.autoInstallOnAppQuit = true;
  autoUpdater.on("update-downloaded", async bilgi => {
    const r = await dialog.showMessageBox(w, {
      type: "info", buttons: ["Şimdi yeniden başlat", "Sonra"], defaultId: 0, cancelId: 1, title: "Nilues güncellemesi",
      message: `Nilues'in yeni sürümü hazır (${bilgi.version}).`, detail: "Yeniden başlatınca güncelleme kurulur. \"Sonra\" derseniz program kapanırken kurulur."
    });
    if (r.response === 0) autoUpdater.quitAndInstall();
  });
  autoUpdater.on("error", e => console.error("Güncelleme kontrolü:", e.message));
  const kontrol = () => autoUpdater.checkForUpdates().catch(() => {});
  kontrol();
  setInterval(kontrol, 6 * 60 * 60 * 1000);
}

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on("second-instance", () => { const w = BrowserWindow.getAllWindows()[0]; if (w) { if (w.isMinimized()) w.restore(); w.focus(); } });
  app.whenReady().then(() => {
    protocol.handle("nilues", req => {
      let p = decodeURIComponent(new URL(req.url).pathname); if (p === "/" || !p) p = "/index.html";
      // Bağlantı programın içinden kaydedildiyse config.js buradan üretilir
      const dosya = dosyaBul(p);
      if (p === "/config.js") {
        const b = ayarOku().baglanti, js = b ? `window.NILUES_CONFIG = ${JSON.stringify(b)};` : fs.readFileSync(dosya, "utf8");
        return new Response(js, { headers: { "content-type": "text/javascript; charset=utf-8", "cache-control": "no-store" } });
      }
      if (!dosya || !fs.existsSync(dosya)) return new Response("Bulunamadı", { status: 404 });
      return net.fetch(pathToFileURL(dosya).toString());
    });
    pencereAc();
  });
  app.on("window-all-closed", () => app.quit());
}

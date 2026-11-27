// Programın sayfaya açtığı güvenli köprü: yedek klasörüne yazma, bağlantı ayarı, sürüm
const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld("niluesMasaustu", {
  bilgi: () => ipcRenderer.invoke("yedek:bilgi"),
  klasorSec: () => ipcRenderer.invoke("yedek:sec"),
  yaz: (parcalar, ad, veri) => ipcRenderer.invoke("yedek:yaz", parcalar, ad, veri),
  varMi: (parcalar, ad) => ipcRenderer.invoke("yedek:var", parcalar, ad),
  klasoruAc: () => ipcRenderer.invoke("yedek:ac"),
  baglantiOku: () => ipcRenderer.invoke("baglanti:oku"),
  baglantiKaydet: b => ipcRenderer.invoke("baglanti:kaydet", b),
  surum: () => ipcRenderer.invoke("uygulama:surum")
});

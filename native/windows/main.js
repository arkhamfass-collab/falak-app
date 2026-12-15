// main.js - عملية Electron الرئيسية لنسخة ويندوز من "الحاسبة الفلكية الشرعية".
//
// الهدف (طلب المستخدم 2026-12-15): تطبيق منفصل كليا عن الإنترنت - لا يحمّل أي رابط خارجي، بل
// الملفات المحلية المرفقة داخل app/ (نسخة طبق الأصل من الموقع، انظر سكربت التحديث في ../README.md
// أو .github/workflows/build-native.yml) عبر file:// مباشرة. لا خادم محلي ولا أي اتصال شبكي لازم
// لعمل التطبيق نفسه (ميزة وحيدة اختيارية - تحديد اسم المكان تلقائيا من الموقع الجغرافي - تحتاج
// إنترنت إن استُعملت، وتتجاهل الفشل بصمت دونه، كما في نسخة الويب تماما).
const { app, BrowserWindow, Menu } = require('electron')
const path = require('node:path')

function createWindow () {
  const win = new BrowserWindow({
    width: 1180,
    height: 860,
    minWidth: 380,
    minHeight: 560,
    backgroundColor: '#0b2033', // يطابق theme_color/background_color في manifest.webmanifest
    icon: path.join(__dirname, 'build', 'icon.png'),
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  })

  Menu.setApplicationMenu(null) // لا حاجة لقائمة محرِّر/عرض تقليدية في تطبيق أحادي الصفحة كهذا

  win.loadFile(path.join(__dirname, 'app', 'index.html'))
}

app.whenReady().then(() => {
  createWindow()
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})

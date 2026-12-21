// main.js - عملية Electron الرئيسية لنسخة ويندوز من "الحاسبة الفلكية الشرعية".
//
// الهدف (طلب المستخدم 2026-12-15): تطبيق منفصل كليا عن الإنترنت - لا يحمّل أي رابط خارجي، بل
// الملفات المحلية المرفقة داخل app/ (نسخة طبق الأصل من الموقع، انظر سكربت التحديث في ../README.md
// أو .github/workflows/build-native.yml) عبر file:// مباشرة. لا خادم محلي ولا أي اتصال شبكي لازم
// لعمل التطبيق نفسه (ميزة وحيدة اختيارية - تحديد اسم المكان تلقائيا من الموقع الجغرافي - تحتاج
// إنترنت إن استُعملت، وتتجاهل الفشل بصمت دونه، كما في نسخة الويب تماما).
const { app, BrowserWindow, Menu, ipcMain } = require('electron')
const path = require('node:path')
const piper = require('./piper-run')

// ---- أصوات إضافية (Piper محلي بدون إنترنت + Microsoft العصبية عبر الإنترنت) تظهر في قائمة الأصوات ----
const base = app.isPackaged ? process.resourcesPath : __dirname
const EDGE = [['ar-SA-HamedNeural', 'Microsoft Hamed Online (Natural) - Arabic (Saudi Arabia)'], ['ar-SA-ZariyahNeural', 'Microsoft Zariyah Online (Natural) - Arabic (Saudi Arabia)']]
const PNAME = { miro: 'Piper Miro Neural (محلي بدون إنترنت) - Arabic (Saudi Arabia)', kareem: 'Piper Kareem Neural (محلي بدون إنترنت) - Arabic (Jordan)' }
ipcMain.handle('vb:voices', () => {
  let p = []
  try { p = piper.available(base) || [] } catch (e) {}
  const fb = p.length ? p[0].id : undefined
  return EDGE.map(([id, name]) => ({ kind: 'edge', id, name, fb })).concat(p.map((v) => ({ kind: 'piper', id: v.id, name: PNAME[v.id] || ('Piper ' + v.id) })))
})
ipcMain.handle('vb:piper', async (_e, text, rate, id) => new Uint8Array(await piper.synth(base, text, rate, id)))
ipcMain.handle('vb:edge', async (_e, text, voice, rate) => {
  const { MsEdgeTTS, OUTPUT_FORMAT } = require('msedge-tts')
  const tts = new MsEdgeTTS({ connectionTimeoutMs: 10000, synthesisTimeoutMs: 40000 })
  await tts.setMetadata(voice, OUTPUT_FORMAT.AUDIO_24KHZ_96KBITRATE_MONO_MP3)
  const { audioStream } = tts.toStream(String(text).replace(/[<>&]/g, ' '), { rate: rate > 0 ? rate : 1 })
  const chunks = []
  await new Promise((resolve, reject) => { audioStream.on('data', (d) => chunks.push(d)); audioStream.on('close', resolve); audioStream.on('end', resolve); audioStream.on('error', reject) })
  const b = Buffer.concat(chunks)
  if (!b.length) throw new Error('no audio')
  return new Uint8Array(b)
})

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
      sandbox: true,
      preload: path.join(__dirname, 'preload.js'),
      autoplayPolicy: 'no-user-gesture-required'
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

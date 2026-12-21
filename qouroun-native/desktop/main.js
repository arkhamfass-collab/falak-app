const { app, BrowserWindow, Menu, ipcMain, session, Tray, nativeImage } = require('electron');
const path = require('path');
const fs = require('fs');
const { execFile } = require('child_process');
let piper, startErr = '';
try { piper = require('./piper-run'); } catch (e) { startErr = (e && e.stack) || String(e); piper = { available: () => false, synth: async () => { throw new Error('piper module failed: ' + startErr); } }; }
const base = app.isPackaged ? process.resourcesPath : __dirname;
const errMsg = e => (e && (e.stack || e.message)) || String(e);
let lastPiperError = '';

// ---------- Piper (offline) ----------
ipcMain.handle('piper:available', () => { try { return piper.available(base); } catch (e) { return false; } });
ipcMain.handle('piper:speak', async (_e, text, rate, id) => {
  try { const b = await piper.synth(base, text, rate, id); return new Uint8Array(b); }
  catch (e) { lastPiperError = errMsg(e); throw new Error('Piper: ' + (e && e.message ? e.message : e)); }
});

// ---------- Microsoft Edge neural voices (needs internet) ----------
async function edgeSynth(text, voice, rate) {
  const { MsEdgeTTS, OUTPUT_FORMAT } = require('msedge-tts');
  const tts = new MsEdgeTTS({ connectionTimeoutMs: 10000, synthesisTimeoutMs: 40000 });
  await tts.setMetadata(voice, OUTPUT_FORMAT.AUDIO_24KHZ_96KBITRATE_MONO_MP3);
  const { audioStream } = tts.toStream(String(text).replace(/[<>&]/g, ' '), { rate: rate > 0 ? rate : 1 });
  const chunks = [];
  await new Promise((res, rej) => { audioStream.on('data', d => chunks.push(d)); audioStream.on('close', res); audioStream.on('end', res); audioStream.on('error', rej); });
  const b = Buffer.concat(chunks);
  if (!b.length) throw new Error('no audio');
  return new Uint8Array(b);
}
ipcMain.handle('edge:speak', (_e, text, voice, rate) => edgeSynth(text, voice, rate));

// ---------- Location: Windows Location Service, then IP ----------
function winLocation() {
  return new Promise((resolve, reject) => {
    if (process.platform !== 'win32') return reject(new Error('not windows'));
    const ps = "$ErrorActionPreference='Stop';Add-Type -AssemblyName System.Device;$w=New-Object System.Device.Location.GeoCoordinateWatcher([System.Device.Location.GeoPositionAccuracy]::Default);$null=$w.TryStart($false,[TimeSpan]::FromSeconds(8));$t=0;while(($w.Position.Location.IsUnknown) -and $t -lt 100){Start-Sleep -Milliseconds 100;$t++};$l=$w.Position.Location;if($l.IsUnknown){throw 'unknown:'+$w.Permission+':'+$w.Status};[string]::Format([Globalization.CultureInfo]::InvariantCulture,'{0},{1},{2}',$l.Latitude,$l.Longitude,$l.Altitude)";
    execFile('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command', ps], { timeout: 15000, windowsHide: true }, (err, out, serr) => {
      if (err) return reject(new Error(String(serr || err.message).trim().slice(0, 200)));
      const p = String(out).trim().split(',').map(Number);
      if (p.length < 2 || !isFinite(p[0]) || !isFinite(p[1])) return reject(new Error('bad output: ' + out));
      resolve({ lat: p[0], lon: p[1], alt: isFinite(p[2]) ? p[2] : 0, src: 'Windows' });
    });
  });
}
async function ipLocation() {
  const apis = [
    ['https://ipwho.is/', j => j.success !== false && { lat: j.latitude, lon: j.longitude }],
    ['https://get.geojs.io/v1/ip/geo.json', j => ({ lat: +j.latitude, lon: +j.longitude })],
    ['https://ipapi.co/json/', j => ({ lat: j.latitude, lon: j.longitude })],
    ['https://ipinfo.io/json', j => { const p = String(j.loc || '').split(','); return { lat: +p[0], lon: +p[1] }; }],
  ];
  let last = '';
  for (const [u, f] of apis) {
    try {
      const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 6000);
      const r = await fetch(u, { signal: ctl.signal }); clearTimeout(t);
      const o = f(await r.json());
      if (o && isFinite(o.lat) && isFinite(o.lon) && !(o.lat === 0 && o.lon === 0)) return { lat: +o.lat, lon: +o.lon, alt: 0, src: 'IP' };
    } catch (e) { last = e.message; }
  }
  throw new Error('IP lookup failed ' + last);
}
ipcMain.handle('geo:get', async () => {
  const errs = [];
  try { return await winLocation(); } catch (e) { errs.push('win: ' + e.message); }
  try { const r = await ipLocation(); r.note = errs.join(' | '); return r; } catch (e) { errs.push('ip: ' + e.message); }
  return { error: errs.join(' | ') };
});

let win = null, tray = null, quitting = false;
function showWin() { if (!win) return; if (win.isMinimized()) win.restore(); win.show(); win.focus(); }
function createWindow() {
  win = new BrowserWindow({ width: 1200, height: 900, autoHideMenuBar: true, title: 'الحاسب الفلكي للقرون', icon: path.join(__dirname, 'build', 'icon.png'),
    webPreferences: { contextIsolation: true, preload: path.join(__dirname, 'preload.js'), backgroundThrottling: false, autoplayPolicy: 'no-user-gesture-required' } });
  Menu.setApplicationMenu(null);
  win.loadFile(path.join(__dirname, 'index.html'));
  // closing the window only hides it: the app stays in the tray so the auto reader keeps running
  win.on('close', e => { if (!quitting) { e.preventDefault(); win.hide(); } });
  win.on('minimize', e => { e.preventDefault(); win.hide(); });
  try {
    tray = new Tray(nativeImage.createFromPath(path.join(__dirname, 'build', 'icon.png')).resize({ width: 16, height: 16 }));
    tray.setToolTip('الحاسب الفلكي للقرون — يعمل في الخلفية');
    tray.setContextMenu(Menu.buildFromTemplate([
      { label: 'إظهار التطبيق', click: showWin },
      { type: 'separator' },
      { label: 'إنهاء التطبيق (إيقاف القراءة الآلية)', click: () => { quitting = true; app.quit(); } },
    ]));
    tray.on('click', showWin);
  } catch (e) {}
}

// ---------- Self test (used by CI on the packaged app) ----------
const SAMPLE = 'الوَقْتُ الآنَ: يَوْمُ السَّبْتِ، السَّاعَةُ التَّاسِعَةُ وَأَرْبَعُونَ دَقِيقَةً. شُرُوقُ الشَّمْسِ السَّاعَةُ السَّادِسَةُ وَأَرْبَعٌ وَعِشْرُونَ دَقِيقَةً وَثَلَاثُونَ ثَانِيَةً.';
const withTimeout = (p, ms, what) => Promise.race([p, new Promise((_, r) => setTimeout(() => r(new Error('timeout ' + what)), ms))]);
async function selfTest(dir) {
  fs.mkdirSync(dir, { recursive: true });
  const lf = path.join(dir, 'selftest-log.txt');
  const L = s => { console.log(s); try { fs.appendFileSync(lf, s + '\n'); } catch (e) {} };
  if (startErr) L('STARTUP ERROR ' + startErr);
  L('packaged=' + app.isPackaged + ' base=' + base + ' node=' + process.versions.node + ' electron=' + process.versions.electron);
  try {
    L('resources/piper: ' + (fs.existsSync(path.join(base, 'piper')) ? fs.readdirSync(path.join(base, 'piper')).join(',') : 'MISSING'));
    const av = piper.available(base); L('piper available: ' + JSON.stringify(av));
    for (const v of (av || [])) { try { const b = await withTimeout(piper.synth(base, SAMPLE, 1, v.id), 60000, 'piper ' + v.id); fs.writeFileSync(path.join(dir, 'packaged-' + v.id + '.wav'), b); L('piper ' + v.id + ' OK bytes ' + b.length); } catch (e) { L('piper ' + v.id + ' FAIL ' + errMsg(e)); } }
  } catch (e) { L('piper FAIL ' + errMsg(e)); }
  try { const b = await withTimeout(edgeSynth(SAMPLE, 'ar-SA-HamedNeural', 1), 40000, 'edge'); fs.writeFileSync(path.join(dir, 'edge-hamed.mp3'), Buffer.from(b)); L('edge OK bytes ' + b.length); } catch (e) { L('edge FAIL ' + errMsg(e)); }
  try { L('winloc ' + JSON.stringify(await withTimeout(winLocation(), 20000, 'winloc'))); } catch (e) { L('winloc FAIL ' + e.message); }
  try { L('iploc ' + JSON.stringify(await withTimeout(ipLocation(), 30000, 'iploc'))); } catch (e) { L('iploc FAIL ' + e.message); }
  L('done');
  app.exit(0);
}
const st = process.argv.find(a => a.startsWith('--selftest='));
const gotLock = st ? true : app.requestSingleInstanceLock();
if (!gotLock) app.quit();
app.on('second-instance', showWin);
app.on('before-quit', () => { quitting = true; });
app.whenReady().then(() => {
  if (!gotLock) return;
  if (st) return selfTest(st.slice(11));
  // allow geolocation permission prompts inside the app window (best effort)
  try { session.defaultSession.setPermissionRequestHandler((wc, perm, cb) => cb(true)); } catch (e) {}
  createWindow();
});
app.on('window-all-closed', () => { if (quitting) app.quit(); });

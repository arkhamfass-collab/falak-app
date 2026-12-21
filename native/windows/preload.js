// preload (sandboxed): يكشف جسراً للأصوات الإضافية ويحقن "غلافاً" لـ speechSynthesis في صفحة التطبيق
// دون أي تعديل على كود التطبيق نفسه: تظهر أصوات Microsoft العصبية وPiper ضمن getVoices().
const { contextBridge, ipcRenderer, webFrame } = require('electron')
const clean = (e) => { throw new Error(String((e && e.message) || e).replace(/^Error invoking remote method '[^']+': (Error: )?/, '')) }
contextBridge.exposeInMainWorld('__vb', {
  voices: () => ipcRenderer.invoke('vb:voices'),
  piper: (text, rate, id) => ipcRenderer.invoke('vb:piper', text, rate, id).catch(clean),
  edge: (text, voice, rate) => ipcRenderer.invoke('vb:edge', text, voice, rate).catch(clean)
})
const SHIM = `(${function () {
  if (window.__vbShim) return
  window.__vbShim = true
  const B = window.__vb
  const real = window.speechSynthesis
  const RU = window.SpeechSynthesisUtterance
  if (!B || !real || !RU) return
  const tgt = new EventTarget()
  let fake = []
  let cur = null
  let keep = null
  const fire = (u, type, extra) => {
    const ev = new Event(type)
    if (extra) Object.assign(ev, extra)
    try { if (typeof u['on' + type] === 'function') u['on' + type](ev) } catch (e) {}
    try { u.dispatchEvent(ev) } catch (e) {}
  }
  class FakeUtt extends EventTarget {
    constructor (text) {
      super()
      this.text = text === undefined ? '' : String(text)
      this.lang = ''; this.rate = 1; this.pitch = 1; this.volume = 1; this.voice = null
      this.onstart = this.onend = this.onerror = this.onboundary = this.onpause = this.onresume = this.onmark = null
    }
  }
  const blobUrl = (b, t) => URL.createObjectURL(new Blob([b], { type: t }))
  function engineSpeak (u) {
    const e = u.voice._e
    const job = { u, stop: false, aud: null }
    cur = job
    ;(async () => {
      fire(u, 'start')
      const txt = String(u.text).replace(/\u0640/g, '')
      const rate = u.rate > 0 ? u.rate : 1
      let url
      try {
        if (e.t === 'edge') {
          try { url = blobUrl(await B.edge(txt, e.id, rate), 'audio/mpeg') } catch (err) {
            if (!e.fb) throw err
            url = blobUrl(await B.piper(txt, rate, e.fb), 'audio/wav')
          }
        } else url = blobUrl(await B.piper(txt, rate, e.id), 'audio/wav')
      } catch (err) {
        if (cur === job) cur = null
        if (!job.stop) fire(u, 'error', { error: 'synthesis-failed', message: String((err && err.message) || err) })
        return
      }
      if (job.stop) { URL.revokeObjectURL(url); return }
      const a = new Audio(url)
      job.aud = a
      a.volume = u.volume >= 0 && u.volume <= 1 ? u.volume : 1
      const done = (err) => {
        URL.revokeObjectURL(url)
        if (cur === job) cur = null
        if (job.stop) return
        if (err) fire(u, 'error', { error: 'audio-hardware' }); else fire(u, 'end')
      }
      a.onended = () => done(false)
      a.onerror = () => done(true)
      a.play().catch(() => done(true))
    })()
  }
  function realSpeak (u) {
    const r = new RU(u.text)
    r.lang = u.lang; r.rate = u.rate; r.pitch = u.pitch; r.volume = u.volume
    if (u.voice && !u.voice._e) { try { r.voice = u.voice } catch (e) {} }
    r.onstart = () => fire(u, 'start')
    r.onend = () => fire(u, 'end')
    r.onerror = (ev) => fire(u, 'error', { error: ev.error })
    r.onboundary = (ev) => fire(u, 'boundary', { charIndex: ev.charIndex })
    keep = r
    real.speak(r)
  }
  const shim = {
    getVoices: () => fake.concat(Array.from(real.getVoices())),
    speak: (u) => { if (u && u.voice && u.voice._e) engineSpeak(u); else realSpeak(u) },
    cancel: () => {
      const j = cur
      if (j) { j.stop = true; cur = null; try { if (j.aud) j.aud.pause() } catch (e) {} fire(j.u, 'error', { error: 'interrupted' }) }
      real.cancel()
    },
    pause: () => { if (cur && cur.aud) cur.aud.pause(); else real.pause() },
    resume: () => { if (cur && cur.aud) cur.aud.play(); else real.resume() },
    get speaking () { return !!cur || real.speaking },
    get pending () { return real.pending },
    get paused () { return real.paused },
    addEventListener: (...a) => tgt.addEventListener(...a),
    removeEventListener: (...a) => tgt.removeEventListener(...a),
    dispatchEvent: (e) => tgt.dispatchEvent(e),
    set onvoiceschanged (f) { shim._ovc = f },
    get onvoiceschanged () { return shim._ovc || null }
  }
  const changed = () => { const ev = new Event('voiceschanged'); try { if (typeof shim._ovc === 'function') shim._ovc(ev) } catch (e) {} tgt.dispatchEvent(ev) }
  try { real.addEventListener('voiceschanged', changed) } catch (e) {}
  Object.defineProperty(window, 'speechSynthesis', { configurable: true, get: () => shim })
  window.SpeechSynthesisUtterance = FakeUtt
  B.voices().then((list) => {
    fake = (list || []).map((v) => ({ name: v.name, lang: 'ar-SA', localService: v.kind === 'piper', default: false, voiceURI: v.name, _e: { t: v.kind, id: v.id, fb: v.fb } }))
    changed()
  }).catch(() => {})
}.toString()})()`
try { webFrame.executeJavaScript(SHIM) } catch (e) {}

// Front for the offline Piper voices.
// Inside Electron the sherpa-onnx native addon can't run (V8 sandbox forbids external buffers),
// so synthesis is done by a small helper process that runs with a real Node.js binary shipped in resources/piper/.
const path = require('path');
const fs = require('fs');
const { fork } = require('child_process');
const core = require('./piper-core');
let child = null, seq = 0;
const waiting = new Map();
function startChild(base) {
  if (child && child.connected) return child;
  const dir = path.join(base, 'piper');
  const nodeExe = path.join(dir, process.platform === 'win32' ? 'node.exe' : 'node');
  if (!fs.existsSync(nodeExe)) throw new Error('node runtime missing: ' + nodeExe);
  const nm = path.join(base, 'app.asar.unpacked', 'node_modules');
  child = fork(path.join(dir, 'worker.js'), [base], {
    execPath: nodeExe, windowsHide: true, serialization: 'json',
    env: Object.assign({}, process.env, { NODE_PATH: nm }),
    stdio: ['ignore', 'pipe', 'pipe', 'ipc'],
  });
  let errTxt = '';
  child.stderr.on('data', d => { errTxt = (errTxt + d).slice(-800); });
  child.stdout.on('data', () => {});
  child.on('message', m => { const w = waiting.get(m.id); if (!w) return; waiting.delete(m.id); m.error ? w.rej(new Error(m.error)) : w.res(Buffer.from(m.wav, 'base64')); });
  child.on('exit', code => { const c = child; child = null; for (const [, w] of waiting) w.rej(new Error('voice engine exited (' + code + ') ' + errTxt)); waiting.clear(); });
  return child;
}
function synth(base, text, rate, id) {
  if (!process.versions.electron) return core.synth(base, text, rate, id);
  return new Promise((res, rej) => {
    let c; try { c = startChild(base); } catch (e) { return rej(e); }
    const k = ++seq; const tm = setTimeout(() => { waiting.delete(k); rej(new Error('voice engine timeout')); }, 90000);
    waiting.set(k, { res: v => { clearTimeout(tm); res(v); }, rej: e => { clearTimeout(tm); rej(e); } });
    c.send({ id: k, text, rate, voice: id });
  });
}
module.exports = { available: core.available, list: core.list, synth };

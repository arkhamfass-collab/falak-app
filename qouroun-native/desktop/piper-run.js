// Offline Arabic TTS (Piper VITS model run through sherpa-onnx). Only present in the "Piper" build.
const fs = require('fs');
const path = require('path');
const cache = {};
const LABELS = { miro: 'ميرو — سعودي، جودة عالية', kareem: 'كريم — أردني' };
const rootDir = base => path.join(base, 'piper');
function list(base) {
  try {
    const r = rootDir(base);
    return fs.readdirSync(r).filter(n => fs.existsSync(path.join(r, n, 'tokens.txt'))).sort((a, b) => (a === 'miro' ? -1 : b === 'miro' ? 1 : a.localeCompare(b))).map(id => ({ id, label: LABELS[id] || id }));
  } catch (e) { return []; }
}
function available(base) {
  const l = list(base);
  if (!l.length) return false;
  require.resolve('sherpa-onnx-node');
  return l;
}
function init(base, id) {
  if (cache[id]) return cache[id];
  const sherpa = require('sherpa-onnx-node');
  const d = path.join(rootDir(base), id);
  const onnx = fs.readdirSync(d).find(f => f.endsWith('.onnx'));
  cache[id] = new sherpa.OfflineTts({
    model: { vits: { model: path.join(d, onnx), tokens: path.join(d, 'tokens.txt'), dataDir: path.join(d, 'espeak-ng-data') }, numThreads: 2, provider: 'cpu', debug: false },
    maxNumSentences: 1,
  });
  return cache[id];
}
function wavBytes(samples, rate) {
  let pk = 0; for (let i = 0; i < samples.length; i++) { const v = Math.abs(samples[i]); if (v > pk) pk = v; }
  const g = pk > 0 && pk < 0.7 ? Math.min(0.85 / pk, 6) : 1; // loudness normalisation
  if (g !== 1) { const o = new Float32Array(samples.length); for (let i = 0; i < o.length; i++) o[i] = samples[i] * g; samples = o; }
  const n = samples.length, buf = Buffer.alloc(44 + n * 2);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + n * 2, 4); buf.write('WAVE', 8); buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22); buf.writeUInt32LE(rate, 24);
  buf.writeUInt32LE(rate * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) { const v = Math.max(-1, Math.min(1, samples[i])); buf.writeInt16LE(Math.round(v * 32767), 44 + i * 2); }
  return buf;
}
async function synth(base, text, rate, id) {
  const l = list(base); if (!l.length) throw new Error('no voices in ' + rootDir(base));
  if (!l.some(v => v.id === id)) id = l[0].id;
  const t = init(base, id);
  const req = { text: String(text).replace(/[\r\n]+/g, ' '), sid: 0, speed: rate > 0 ? rate : 1 };
  const a = t.generateAsync ? await t.generateAsync(req) : t.generate(req);
  return wavBytes(a.samples, a.sampleRate);
}
module.exports = { available, synth, list };

// Offline Arabic TTS (Piper VITS model run through sherpa-onnx). Only present in the "Piper" build.
const fs = require('fs');
const path = require('path');
let tts = null;
const voiceDir = base => path.join(base, 'piper', 'voice');
function available(base) {
  try {
    if (!fs.existsSync(path.join(voiceDir(base), 'tokens.txt'))) return false;
    require.resolve('sherpa-onnx-node');
    return true;
  } catch (e) { return false; }
}
function init(base) {
  if (tts) return tts;
  const sherpa = require('sherpa-onnx-node');
  const d = voiceDir(base);
  const onnx = fs.readdirSync(d).find(f => f.endsWith('.onnx'));
  tts = new sherpa.OfflineTts({
    model: { vits: { model: path.join(d, onnx), tokens: path.join(d, 'tokens.txt'), dataDir: path.join(d, 'espeak-ng-data') }, numThreads: 2, provider: 'cpu', debug: false },
    maxNumSentences: 1,
  });
  return tts;
}
function wavBytes(samples, rate) {
  const n = samples.length, buf = Buffer.alloc(44 + n * 2);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + n * 2, 4); buf.write('WAVE', 8); buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22); buf.writeUInt32LE(rate, 24);
  buf.writeUInt32LE(rate * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) { const v = Math.max(-1, Math.min(1, samples[i])); buf.writeInt16LE(Math.round(v * 32767), 44 + i * 2); }
  return buf;
}
async function synth(base, text, rate) {
  const t = init(base);
  const req = { text: String(text).replace(/[\r\n]+/g, ' '), sid: 0, speed: rate > 0 ? rate : 1 };
  const a = t.generateAsync ? await t.generateAsync(req) : t.generate(req);
  return wavBytes(a.samples, a.sampleRate);
}
module.exports = { available, synth };

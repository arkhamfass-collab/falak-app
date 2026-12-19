const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
function piperDir(base) { return path.join(base, 'piper'); }
function modelPath(dir) {
  const v = path.join(dir, 'voices');
  if (!fs.existsSync(v)) return null;
  const f = fs.readdirSync(v).find(x => x.endsWith('.onnx'));
  return f ? path.join(v, f) : null;
}
function available(base) {
  const d = piperDir(base);
  return fs.existsSync(path.join(d, 'piper.exe')) && !!modelPath(d);
}
// Returns a Buffer holding a WAV file.
function synth(base, text, rate) {
  return new Promise((resolve, reject) => {
    const d = piperDir(base), model = modelPath(d);
    if (!model) return reject(new Error('Piper voice not found'));
    const out = path.join(os.tmpdir(), 'qouroun-piper-' + process.pid + '-' + Date.now() + '-' + Math.random().toString(36).slice(2) + '.wav');
    const ls = (rate && rate > 0) ? (1 / rate).toFixed(3) : '1.0';
    const p = spawn(path.join(d, 'piper.exe'), ['--model', model, '--output_file', out, '--length_scale', ls], { cwd: d, windowsHide: true });
    let err = '';
    p.stderr.on('data', x => { err += x; });
    p.on('error', reject);
    p.on('close', code => {
      try {
        if (code !== 0 || !fs.existsSync(out)) return reject(new Error('piper exit ' + code + ' ' + err.slice(-300)));
        const b = fs.readFileSync(out); fs.unlinkSync(out); resolve(b);
      } catch (e) { reject(e); }
    });
    p.stdin.write(Buffer.from(String(text).replace(/[\r\n]+/g, ' ') + '\n', 'utf8'));
    p.stdin.end();
  });
}
module.exports = { available, synth };

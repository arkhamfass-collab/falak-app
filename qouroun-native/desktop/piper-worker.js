// Runs under a real Node.js (not Electron). Receives {id,text,rate,voice}, answers {id,wav(base64)} or {id,error}.
const path = require('path');
const core = require('./core.js');
const base = process.argv[2];
process.on('message', async m => {
  try { const b = await core.synth(base, m.text, m.rate, m.voice); process.send({ id: m.id, wav: b.toString('base64') }); }
  catch (e) { process.send({ id: m.id, error: (e && e.stack) || String(e) }); }
});
process.on('disconnect', () => process.exit(0));

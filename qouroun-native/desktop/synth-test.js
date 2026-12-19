// CI helper: synthesize a sample WAV with the bundled Piper voice.
const fs = require('fs');
const piper = require('./piper-run');
const text = process.argv[3] || 'الوَقْتُ الآنَ: يَوْمُ السَّبْتِ، السَّاعَةُ التَّاسِعَةُ وَأَرْبَعُونَ دَقِيقَةً. شُرُوقُ الشَّمْسِ السَّاعَةُ السَّادِسَةُ وَأَرْبَعٌ وَعِشْرُونَ دَقِيقَةً وَثَلَاثُونَ ثَانِيَةً. المَيْلُ الكُلِّيُّ لِدَائِرَةِ البُرُوجِ ثَلَاثَةٌ وَعِشْرُونَ دَرَجَةً.';
piper.synth(__dirname, text, 1).then(b => { fs.writeFileSync(process.argv[2], b); console.log('wav bytes', b.length); }).catch(e => { console.error(e); process.exit(1); });

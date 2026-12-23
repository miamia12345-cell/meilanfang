// After editing places.json, run `node data/build.js` from the map directory.
// places.js lets the module open directly from disk; places.json is the canonical dataset.
const fs = require('node:fs');
const path = require('node:path');
const directory = __dirname;
const places = JSON.parse(fs.readFileSync(path.join(directory, 'places.json'), 'utf8'));
if (!Array.isArray(places)) throw new Error('places.json must contain an array');
fs.writeFileSync(path.join(directory, 'places.js'), `window.MEI_MAP_PLACES = ${JSON.stringify(places, null, 2)};\n`, 'utf8');
console.log(`Updated places.js with ${places.length} places.`);

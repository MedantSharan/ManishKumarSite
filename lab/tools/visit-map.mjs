// Turn an OpenStreetMap Overpass export (roads + parks around the clinic) into lab/data/visit-map.json for visit.html's
// dotted map. Usage (from the site root): node lab/tools/visit-map.mjs raw.json
// The query that made raw.json (overpass-api.de/api/interpreter):
//   [out:json];(way(around:450,25.601648,85.156080)["highway"~"^(primary|secondary|tertiary|residential|unclassified|living_street|service)$"];
//   way(around:700,25.601648,85.156080)["leisure"="park"];);out geom;
// Nearby places (optional 2nd file, poi.json): nwr(around:1500)["name"~"domino|gravity",i] plus named amenities/shops within 600 m,
//   queried with `out center tags;`. Only the landmarks in PICK are kept (people know them), with a clean display name.
// Output: metres from the clinic (x east, y south), clipped to a box; roads as polylines (major/minor), the landmark park as a polygon.
// Data © OpenStreetMap contributors (ODbL): credit it on the page.
import fs from 'node:fs';
const LAT = 25.601648, LON = 85.156080, BX = 320, BY = 420;   // half-width / half-height of the box, metres
const d = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const m = (lat, lon) => [Math.round((lon - LON) * 111320 * Math.cos(LAT * Math.PI / 180)), Math.round((LAT - lat) * 110574)];
const inBox = ([x, y]) => Math.abs(x) <= BX * 1.3 && Math.abs(y) <= BY * 1.3;
const roads = [], parks = [], EN = { 'रेलवे हंटर मार्ग': 'Railway Hunter Marg' };
for (const e of d.elements) {
  const pts = (e.geometry || []).map(g => m(g.lat, g.lon));
  if (e.tags.leisure === 'park') { parks.push({ name: e.tags.name || '', pts }); continue; }
  if (!pts.some(inBox)) continue;
  // street names for the labels: English where OSM has it; the one Hindi-only name near the clinic, transliterated
  const nm = e.tags['name:en'] || EN[e.tags.name] || (/^[\x00-\x7F]+$/.test(e.tags.name || '') ? e.tags.name : '');
  roads.push({ k: /secondary|tertiary|primary/.test(e.tags.highway) ? 'major' : 'minor', pts, ...(nm ? { n: nm } : {}) });
}
// the landmark: Manju Sinha Smriti Park (OSM calls it "Manju devi smriti park")
const park = parks.find(p => /manju/i.test(p.name)) || null;
const PICK = { 'gravity mall': 'Gravity Mall', "Domino's": "Domino's", 'Vishal Mega Mart': 'Vishal Mega Mart', 'KFC': 'KFC', 'Apollo Trauma Centre': 'Apollo Trauma Centre', 'Gyatri Mandir': 'Gayatri Mandir' };
const places = [];
if (process.argv[3]) for (const e of JSON.parse(fs.readFileSync(process.argv[3], 'utf8')).elements) {
  const name = PICK[e.tags.name]; if (!name || places.some(p => p.n === name)) continue;
  const [x, y] = m(e.lat ?? e.center.lat, e.lon ?? e.center.lon); places.push({ n: name, x, y });
}
const out = { box: [BX, BY], roads, park: park && park.pts, places, credit: '© OpenStreetMap contributors' };
fs.writeFileSync('lab/data/visit-map.json', JSON.stringify(out));
const pc = park ? park.pts.reduce((a, p) => [a[0] + p[0] / park.pts.length, a[1] + p[1] / park.pts.length], [0, 0]) : null;
console.log('roads', roads.length, '(major', roads.filter(r => r.k === 'major').length + ')', 'park', park ? `${park.name} at ${pc.map(Math.round)} m, ${park.pts.length} pts` : 'none', 'bytes', fs.statSync('lab/data/visit-map.json').size);

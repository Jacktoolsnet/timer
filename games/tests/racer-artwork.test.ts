import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=(path:string)=>readFileSync(new URL(path,import.meta.url));
test('Future Racer artwork stays consistent between Games, Company and the empty leaderboard',()=>{
 for(const name of ['jacktools-racer-mark.svg','jacktools-racer-concept.png']){
  assert.deepEqual(read('../public/images/'+name),read('../../company/public/images/games/'+name));
 }
 const mark=read('../public/images/jacktools-racer-mark.svg').toString();
 assert.ok(!/\bid=/.test(mark),'inline artwork must not introduce duplicate SVG IDs');
 assert.match(mark,/cyan Y seam/);
 assert.match(mark,/separate low crescent halves/);
 const empty=read('../src/components/LeaderboardEmpty.astro').toString();
 assert.match(empty,/jacktools-racer-mark\.svg\?raw/);
 assert.match(empty,/set:html=\{racerArtwork\}/);
 const png=read('../public/images/jacktools-racer-concept.png');
 assert.equal(png.readUInt32BE(16),1672,'keep declared hero image width');
 assert.equal(png.readUInt32BE(20),941,'keep declared hero image height');
});

test('garage sketches use current native vehicle artwork, not the old generic pictograms',()=>{
 const garage=read('../src/components/VehicleGarage.astro').toString();
 assert.match(garage,/jacktools-future-bike-mark\.svg/);assert.match(garage,/jacktools-racer-mark\.svg/);
 const bike=read('../public/images/jacktools-future-bike-mark.svg').toString();
 assert.ok(!/\bid=/.test(bike));assert.match(bike,/shallow closed jet canopy/);assert.match(bike,/tyre-following nose/);assert.match(bike,/red brake lens/);
});

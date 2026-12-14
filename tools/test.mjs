// test.mjs — headless checks: breadth counts, seeded pass, priced forecast,
// changed return, death/win outcomes. Run: node tools/test.mjs
import assert from 'node:assert';
import { COUNTS, SPECIES, GEAR, WARDENS, MODES } from '../game/src/data.js';
import { generatePass, bandFor } from '../game/src/world.js';
import { createRun, move, forecast, applyChoice, changePass, outcomeReport } from '../game/src/engine.js';

assert.deepEqual(COUNTS, { regions: 9, bands: 100, modes: 7, species: 96, gear: 72, wardens: 36, quests: 3 });
assert.equal(new Set(SPECIES.map(s => s.name)).size, 96);
assert.equal(new Set(GEAR.map(g => g.name)).size, 72);
assert.equal(new Set(WARDENS.map(w => w.name)).size, 36);
assert.equal(MODES.length, 7);

// Seeded determinism + one quest + nine connected regions with gates.
const a = generatePass('nine-bells-7', 0), b = generatePass('nine-bells-7', 0);
assert.equal(a.quest.target, b.quest.target);
assert.equal(a.regions.length, 9);
assert.ok(a.clue.includes(a.quest.target), 'true clue names the quest target');
for (let i = 0; i < 8; i++) assert.ok(a.regions[i].grid.some(row => row.includes('>')), `region ${i + 1} has east gate`);
for (let i = 1; i < 9; i++) assert.ok(a.regions[i].grid.some(row => row.includes('<')), `region ${i + 1} has west gate`);
const kinds = new Set();
for (let s = 0; s < 60; s++) kinds.add(generatePass('seed-' + s, 0).quest.kind);
assert.deepEqual([...kinds].sort(), ['beast', 'curse', 'relic'], 'all three quest kinds occur');
let lo = 101, hi = 0;
for (let r = 0; r < 9; r++) for (let x = 0; x < 42; x++) for (let y = 0; y < 24; y++) {
  const band = bandFor(r, x, y); lo = Math.min(lo, band); hi = Math.max(hi, band);
}
assert.ok(lo <= 3 && hi >= 98, `bands span ${lo}..${hi}`);

// Gate gear is placed before it is needed.
assert.ok(a.regions[1].items.some(i => i.gear.kind === 'rope'), 'rope in region 2');
assert.ok(a.regions[3].items.some(i => i.gear.kind === 'crampons'), 'crampons in region 4');

// Priced ordinary encounter: five exact options, rope-swing into crevasse kills.
const s = createRun('nine-bells-7', 0);
s.region = 4; s.x = 24; s.y = 10; s.snowLoad = 6;
s.pack = [GEAR.find(g => g.kind === 'rope' && g.power === 3), GEAR.find(g => g.kind === 'ice axe' && g.power === 3)];
const r = s.pass.regions[4];
r.grid[11][26] = 'v'; r.grid[12][26] = 'v';
const wolf = { name: 'alpha ridge wolf', glyph: 'w', hp: 13, maxHp: 13, atk: 4, intent: 'lunge', note: 'lunges downhill', x: 25, y: 11, alive: true, warden: false };
r.foes.push(wolf);
s.encounter = forecast(s, wolf);
assert.equal(s.encounter.options.length, 5);
assert.ok(s.encounter.options.every(o => o.detail.length > 8), 'every option priced in words');
assert.match(s.encounter.options[1].detail, /CREVASSE/);
applyChoice(s, 1);
assert.equal(wolf.alive, false, 'rope-swing drops the wolf into the crevasse');
assert.equal(s.choicesMade, 1);

// Movement + turn/weather advance.
const hpBefore = s.hp; move(s, -1, 0); assert.ok(s.turn > 0 && s.hp <= hpBefore);

// Changed return journey.
changePass(s);
assert.equal(s.returning, true);
assert.ok(s.pass.regions.every(reg => reg.changed), 'every region changed on return');

// Death ends the run with a report; home wins it.
const d = createRun('nine-bells-7', 0); d.hp = 1;
const foe = { name: 'maw hound', glyph: 'H', hp: 16, maxHp: 16, atk: 9, intent: 'guard', note: 'guards', x: d.x + 1, y: d.y, alive: true, warden: false };
d.pass.regions[0].foes.push(foe); d.encounter = forecast(d, foe); applyChoice(d, 4);
assert.equal(d.outcome, 'dead');
assert.match(outcomeReport(d).join(' '), /DEATH/);
const w = createRun('nine-bells-7', 0); w.returning = true; w.pass.quest.done = true; w.x = 5; w.y = 12;
move(w, -1, 0);
assert.equal(w.outcome, 'won');
assert.match(outcomeReport(w).join(' '), /HOME/);

console.log('ALL TESTS PASS: 9 regions, 100 bands, 7 modes, 96 species, 72 gear, 36 wardens; priced forecast; changed return; death/win reports.');

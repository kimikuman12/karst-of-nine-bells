// world.js — seeded generation of the nine-region pass.
// Tiles: . path  " grass  T pine  , scree  * snow  i ice  v crevasse  ~ river
//        = bridge/rope  ^ cliff  # peak  H house  O anchor  B bell  + camp
//        S curse stone  R relic ground  < > gates  D deep snow
import { Rng, clamp } from './rng.js';
import { REGIONS, SPECIES, GEAR, WARDENS, QUESTS, LANDMARKS, MODES } from './data.js';

export const W = 42, H = 24;
export const bandFor = (region, x, y) =>
  clamp(Math.round(1 + region * 11 + (x / W) * 8 + (1 - y / H) * 3), 1, 100); // 100 altitude bands

const GATE_GEAR_BY_REGION = { 1: 'rope', 2: 'snowshoes', 3: 'crampons', 4: 'pitons', 5: 'wind cloak', 6: 'ice axe', 7: 'lantern' };

function carveRoute(rng, grid) {
  // A guaranteed winding route west gate -> east gate, so every seed is crossable.
  let y = 12; const route = [];
  for (let x = 1; x < W - 1; x++) {
    grid[y][x] = '.'; route.push([x, y]);
    if (rng.chance(0.45)) {
      const ny = clamp(y + rng.pick([-2, -1, 1, 2]), 3, H - 4);
      for (let yy = Math.min(y, ny); yy <= Math.max(y, ny); yy++) { grid[yy][x] = '.'; route.push([x, yy]); }
      y = ny;
    }
  }
  return route;
}

function scatter(rng, grid, ch, count, avoid) {
  let placed = 0, guard = 0;
  while (placed < count && guard++ < 400) {
    const x = rng.range(2, W - 3), y = rng.range(2, H - 3);
    if (avoid.has(x + ',' + y) || grid[y][x] === '.' || grid[y][x] === '#') continue;
    grid[y][x] = ch; placed++;
  }
}

function makeRegion(rng, ri, quest) {
  const meta = REGIONS[ri];
  const grid = Array.from({ length: H }, () => Array(W).fill('"'));
  for (let x = 0; x < W; x++) { grid[0][x] = '#'; grid[1][x] = rng.chance(0.7) ? '^' : '#'; grid[H - 1][x] = '#'; }
  for (let y = 0; y < H; y++) { grid[y][0] = '#'; grid[y][W - 1] = '#'; }
  // Altitude texture: higher (east/north) = snow, ice, cliff.
  for (let y = 2; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
    const alt = ri / 8 * 0.65 + x / W * 0.25 + (1 - y / H) * 0.1 + rng.float() * 0.18;
    grid[y][x] = alt > 0.92 ? '^' : alt > 0.78 ? 'i' : alt > 0.62 ? '*' : alt > 0.45 ? ',' : rng.chance(0.3) ? 'T' : '"';
  }
  const route = carveRoute(rng, grid);
  const avoid = new Set(route.map(([x, y]) => x + ',' + y));
  grid[12][0] = ri === 0 ? 'H' : '<';
  grid[route[route.length - 1][1]][W - 1] = ri === 8 ? '#' : '>';
  if (ri === 0) { // village: lit houses, elder, camp
    for (const [x, y] of [[4, 8], [6, 15], [9, 9], [11, 16], [13, 8]]) grid[y][x] = 'H';
    grid[12][7] = '+'; scatter(rng, grid, 'T', 26, avoid);
  }
  if (meta.biome === 'forest') scatter(rng, grid, 'T', 70, avoid);
  if (meta.biome === 'river') { // three channels crossed by one rope bridge on the route
    for (const cx of [13, 21, 29]) for (let y = 2; y < H - 1; y++) if (grid[y][cx] !== '.') grid[y][cx] = '~';
    const [bx, by] = route[Math.floor(route.length / 2)]; grid[by][bx] = '=';
  }
  if (meta.biome === 'crevasse' || meta.biome === 'summit') {
    for (let i = 0; i < 5; i++) { let x = rng.range(6, W - 8), y = rng.range(4, H - 6);
      for (let s = 0; s < 9; s++) { if (!avoid.has(x + ',' + y)) grid[y][x] = 'v'; x += rng.pick([0, 1, 1]); y += rng.pick([-1, 0, 1]); y = clamp(y, 2, H - 3); } }
    scatter(rng, grid, 'O', 6, avoid);
  }
  if (meta.biome === 'ice' || meta.biome === 'summit') { scatter(rng, grid, 'i', 60, avoid); scatter(rng, grid, 'D', 26, avoid); }
  if (meta.biome === 'wind') { scatter(rng, grid, '^', 34, avoid); scatter(rng, grid, 'O', 5, avoid); }
  if (meta.biome === 'shrine') { grid[10][30] = 'B'; grid[11][30] = 'B'; scatter(rng, grid, 'T', 18, avoid); }
  if (ri === 8) grid[11][36] = quest.kind === 'relic' ? 'R' : quest.kind === 'curse' ? 'S' : 'B';
  if (quest.kind === 'curse' && ri >= 6) scatter(rng, grid, 'S', 2, avoid);
  scatter(rng, grid, '+', ri % 3 === 1 ? 1 : 0, avoid);
  scatter(rng, grid, 'O', 3, avoid);

  // Foes: species whose habitat includes this region, forms by altitude.
  const pool = SPECIES.filter(s => s.habitat.includes(ri));
  const foes = [];
  const nFoes = ri === 0 ? 0 : 3 + Math.floor(ri / 2);
  for (let i = 0; i < nFoes && pool.length; i++) {
    const sp = pool[rng.int(pool.length)];
    foes.push({ species: sp, name: sp.name, glyph: sp.glyph, hp: sp.hp, maxHp: sp.hp, atk: sp.atk,
      intent: sp.intent, note: sp.note, x: rng.range(18, W - 4), y: rng.range(4, H - 5), alive: true, warden: false });
  }
  if (ri >= 4) { // one warden guards the high regions
    const wd = WARDENS[ri * 4 + rng.int(4)];
    foes.push({ species: null, name: wd.name, glyph: '&', hp: wd.hp, maxHp: wd.hp, atk: wd.atk,
      intent: 'guard', note: 'guards the gate ground', x: W - 6, y: 11, alive: true, warden: true });
  }
  // Gear found in the pass gates the danger ahead: gate gear is placed before it is needed.
  const items = [];
  const gateKind = GATE_GEAR_BY_REGION[ri];
  if (gateKind) {
    const g = GEAR.find(g => g.kind === gateKind && g.power === 2 + Math.floor(ri / 3));
    const [x, y] = route[Math.floor(route.length * 0.55)];
    items.push({ gear: g, x, y: clamp(y - 1, 2, H - 3), taken: false });
  }
  if (quest.kind === 'curse' && ri === 5) {
    const g = GEAR.find(g => g.kind === 'bell hammer' && g.power === 3);
    const [x, y] = route[10]; items.push({ gear: g, x, y: clamp(y + 1, 2, H - 3), taken: false });
  }
  const extra = GEAR[rng.int(GEAR.length)];
  items.push({ gear: extra, x: rng.range(8, W - 6), y: rng.range(4, H - 5), taken: false });
  return { index: ri, meta, grid, route, foes, items, visited: ri === 0, changed: false };
}

export function generatePass(seedText, modeIdx = 0) {
  const rng = new Rng(seedText + ':pass');
  const mode = MODES[modeIdx];
  let questDef = QUESTS[rng.int(QUESTS.length)];
  if (mode.name === 'Beast Hunt') questDef = QUESTS[2];
  if (mode.name === 'Curse Winter') questDef = QUESTS[1];
  if (mode.name === 'Relic Race') questDef = QUESTS[0];
  const quest = { kind: questDef.kind, verb: questDef.verb, target: rng.pick(questDef.targets),
    region: 8, stonesLeft: questDef.kind === 'curse' ? 3 : 0, done: false };
  const landmark = rng.pick(LANDMARKS);
  const clue = `The elder's true clue: "${quest.target} waits in ${REGIONS[8].name}, past ${landmark}. ` +
    (quest.kind === 'relic' ? 'Carry it home; the pass will not let you leave the way you came unchanged."'
      : quest.kind === 'curse' ? 'Bring a bell hammer. Three stones hold it; break all three, then come home."'
      : 'Wound it twice and it will flee the pass. Then come home through the storm."');
  const regions = REGIONS.map((_, ri) => makeRegion(rng, ri, quest));
  return { seed: String(seedText), mode, modeIdx, quest, clue, landmark, regions };
}

// engine.js — turns, breath and altitude, weather, and the heart of the game:
// every ordinary encounter shows its options with exact priced outcomes BEFORE
// you commit. Altitude is a weapon: fight downhill, knock foes into crevasses,
// shout avalanches off loaded snow, or drop your pack and slip past.
import { clamp, manhattan } from './rng.js';
import { generatePass, bandFor, W, H } from './world.js';
import { GEAR } from './data.js';

export const WINDS = ['north', 'east', 'south', 'west'];
const WIND_VEC = [[0, -1], [1, 0], [0, 1], [-1, 0]];

export function createRun(seed = 'nine-bells', modeIdx = 0) {
  const pass = generatePass(seed, modeIdx);
  const startGear = [GEAR.find(g => g.kind === 'ration tin' && g.power === 2)];
  return {
    pass, seed: String(seed), modeIdx, region: 0, x: 3, y: 12,
    hp: pass.mode.hp, maxHp: pass.mode.hp, breath: 20, maxBreath: 20,
    pack: startGear, turn: 0, wind: 1, windTurns: 6, snowLoad: 2,
    stormRegion: 9 - pass.mode.storm, returning: false, encounter: null,
    outcome: null, cause: '', score: 0, maxBand: 1, kills: 0, choicesMade: 0,
    log: [pass.clue, `Quest: ${pass.quest.verb.toLowerCase()} ${pass.quest.target}. Then come home.`],
  };
}
export const regionOf = s => s.pass.regions[s.region];
export const tileAt = (s, x, y) => (x < 0 || y < 0 || x >= W || y >= H) ? '#' : regionOf(s).grid[y][x];
export const hasGear = (s, kind) => s.pack.some(g => g.kind === kind);
export const bandHere = s => bandFor(s.region, s.x, s.y);
function say(s, line) { s.log.push(line); if (s.log.length > 40) s.log.shift(); }

function breathCost(s, tile, dx, dy) {
  let cost = 1;
  const band = bandHere(s);
  if (band > 60) cost += 1;               // thin air
  if (band > 85) cost += 1;
  if (tile === 'D' && !hasGear(s, 'snowshoes')) cost += 2;
  if (tile === ',' || tile === '*') cost += 0;
  if (dx === -WIND_VEC[s.wind][0] && dy === -WIND_VEC[s.wind][1] && s.region >= 5 && !hasGear(s, 'wind cloak')) cost += 1;
  if (dy < 0) cost += 1;                  // uphill is priced
  return cost;
}

export function passable(s, x, y) {
  const t = tileAt(s, x, y);
  if (t === '#' || t === 'H') return { ok: false, why: 'solid rock' };
  if (t === 'v' && !hasGear(s, 'rope')) return { ok: false, why: 'a crevasse — you need rope' };
  if (t === '~') return { ok: false, why: 'fast water — find the rope bridge' };
  if (t === '^' && !hasGear(s, 'ice axe')) return { ok: false, why: 'a cliff — you need an ice axe' };
  return { ok: true, tile: t };
}

export function foeAt(s, x, y) { return regionOf(s).foes.find(f => f.alive && f.x === x && f.y === y); }
export function adjacentFoe(s) {
  return regionOf(s).foes.find(f => f.alive && manhattan(f.x, f.y, s.x, s.y) === 1) || null;
}

// ---- The priced forecast: exact outcomes, no hidden dice. ----
export function forecast(s, foe) {
  const band = bandHere(s), foeBand = bandFor(s.region, foe.x, foe.y);
  const downhill = clamp(band - foeBand, -2, 3);           // altitude is a weapon
  const axe = hasGear(s, 'ice axe') ? 2 : 0;
  const strike = 7 + axe + downhill;
  const windBonus = (s.region >= 5 && foe.intent === 'gust') ? 2 : 0;
  const retaliation = Math.max(0, foe.atk - 1 + windBonus - (hasGear(s, 'wool layers') ? 1 : 0));
  const anchorNear = nearestAnchor(s) !== null;
  const knockDir = [Math.sign(foe.x - s.x), Math.sign(foe.y - s.y)];
  const landing = tileAt(s, foe.x + knockDir[0] * 2, foe.y + knockDir[1] * 2);
  const fall = landing === 'v' ? 99 : landing === '~' ? 8 : 3 + Math.max(0, foeBand - band);
  const options = [
    { key: '1', name: 'Strike', detail: `deal ${strike} (7${axe ? '+2 axe' : ''}${downhill ? ` ${downhill > 0 ? '+' : ''}${downhill} altitude` : ''}); take ${foe.hp - strike <= 0 ? 0 : retaliation} back`,
      dmg: strike, taken: foe.hp - strike <= 0 ? 0 : retaliation, breath: 2 },
    { key: '2', name: 'Rope-swing', detail: anchorNear || hasGear(s, 'rope')
        ? `knock it ${landing === 'v' ? 'INTO THE CREVASSE — it falls' : `2 tiles, ${fall} fall damage`}; take 0; rope frays`
        : 'needs rope or a nearby anchor O', dmg: fall, taken: 0, breath: 3, disabled: !(anchorNear || hasGear(s, 'rope')) },
    { key: '3', name: 'Shout avalanche', detail: s.snowLoad >= 5
        ? `snow load ${s.snowLoad}/10: bury it for 12, you take 2 and lose the route tile`
        : `snow load ${s.snowLoad}/10 — too thin to slide (needs 5)`, dmg: 12, taken: 2, breath: 4, disabled: s.snowLoad < 5 },
    { key: '4', name: 'Drop pack, slip past', detail: s.pack.length
        ? `lose ${s.pack[s.pack.length - 1].name}, gain 6 breath, no damage, foe keeps the tile`
        : 'pack is empty — nothing to drop', dmg: 0, taken: 0, breath: -6, disabled: !s.pack.length, slip: true },
    { key: '5', name: 'Brace & breathe', detail: `+5 breath, take ${Math.max(0, retaliation - 2)} (braced), foe intent: ${foe.intent}`,
      dmg: 0, taken: Math.max(0, retaliation - 2), breath: -5 },
  ];
  return { foe, strike, retaliation, options, intent: foe.intent, note: foe.note };
}
function nearestAnchor(s) {
  let best = null;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++)
    if (tileAt(s, x, y) === 'O' && manhattan(x, y, s.x, s.y) <= 3) best = [x, y];
  return best;
}

export function applyChoice(s, idx) {
  if (!s.encounter || s.outcome) return s;
  const foe = s.encounter.foe, opt = s.encounter.options[idx];
  if (!opt || opt.disabled) { say(s, `${opt ? opt.name : 'That'} is not open to you here.`); return s; }
  s.choicesMade++;
  if (opt.slip) { const lost = s.pack.pop(); say(s, `You drop the ${lost.name} and slip past the ${foe.name}.`); }
  else if (opt.dmg > 0) {
    foe.hp -= opt.dmg;
    say(s, `${opt.name}: ${opt.dmg >= 99 ? `the ${foe.name} falls into blue dark` : `${opt.dmg} damage to the ${foe.name}`}.`);
    if (foe.hp <= 0) { foe.alive = false; s.kills++; s.score += foe.warden ? 120 : 25; say(s, `The ${foe.name} is done. (+${foe.warden ? 120 : 25})`); checkBeast(s, foe); }
    else if (idx === 1) { foe.x = clamp(foe.x + Math.sign(foe.x - s.x) * 2, 1, W - 2); foe.y = clamp(foe.y + Math.sign(foe.y - s.y) * 2, 1, H - 2); }
  } else say(s, `${opt.name}. The ${foe.name} watches: intent ${foe.intent}.`);
  if (opt.taken > 0 && foe.alive) hurt(s, opt.taken, `the ${foe.name}`);
  s.breath = clamp(s.breath - opt.breath, 0, s.maxBreath);
  s.encounter = null;
  endTurn(s);
  return s;
}

function hurt(s, dmg, cause) {
  s.hp -= dmg; say(s, `You take ${dmg} from ${cause}. HP ${Math.max(0, s.hp)}/${s.maxHp}.`);
  if (s.hp <= 0 && !s.outcome) finish(s, false, `killed by ${cause} in ${regionOf(s).meta.name}, band ${bandHere(s)}`);
}
function checkBeast(s, foe) {
  if (s.pass.quest.kind === 'beast' && foe.warden && s.region === 8 && !s.pass.quest.done) completeQuest(s);
}

export function move(s, dx, dy) {
  if (s.outcome) return s;
  if (dx === 0 && dy === 0) { // wait and breathe: the pass rewards patience
    s.breath = clamp(s.breath + 4, 0, s.maxBreath); say(s, `You rest. Breath ${s.breath}/${s.maxBreath}.`);
    endTurn(s); return s;
  }
  if (s.encounter) { // stepping away from an open encounter costs the retaliation
    const foe = s.encounter.foe; hurt(s, s.encounter.retaliation, `the ${foe.name} as you turn away`); s.encounter = null;
    if (s.outcome) return s;
  }
  const nx = s.x + dx, ny = s.y + dy;
  const foe = foeAt(s, nx, ny);
  if (foe) { s.encounter = forecast(s, foe); say(s, `Ordinary encounter: ${foe.name} (${foe.hp} HP) — intent ${foe.intent}: ${foe.note}. Choose 1-5.`); return s; }
  const gate = tileAt(s, nx, ny);
  if (gate === '>' && s.region < 8) { s.region++; s.x = 1; s.y = 12; regionOf(s).visited = true; say(s, `Region ${s.region + 1}/9: ${regionOf(s).meta.name}. ${regionOf(s).meta.blurb}`); endTurn(s); return s; }
  if (gate === '<' && s.region > 0) { s.region--; s.x = W - 2; s.y = regionOf(s).route[regionOf(s).route.length - 1][1]; say(s, `Back into ${regionOf(s).meta.name}${s.returning ? ' — changed since you passed' : ''}.`); endTurn(s); return s; }
  const p = passable(s, nx, ny);
  if (!p.ok) { say(s, `Blocked: ${p.why}.`); return s; }
  const cost = breathCost(s, p.tile, dx, dy);
  if (s.breath <= 0) { hurt(s, 1, 'thin air'); }
  s.breath = clamp(s.breath - cost, 0, s.maxBreath);
  s.x = nx; s.y = ny;
  s.maxBand = Math.max(s.maxBand, bandHere(s));
  if (p.tile === 'i' && !hasGear(s, 'crampons')) { s.x = clamp(s.x + dx, 1, W - 2); say(s, 'Ice! You slide a tile — crampons would hold.'); }
  if (p.tile === '+') { s.hp = clamp(s.hp + 8, 0, s.maxHp); s.breath = s.maxBreath; regionOf(s).grid[s.y][s.x] = '.'; say(s, 'Camp: +8 HP, breath full.'); }
  if (p.tile === 'B') say(s, 'A bell post. It rings once, for you.');
  pickUp(s); questTile(s, p.tile);
  if (s.returning && s.region === 0 && s.x <= 4) finish(s, true, 'home to Lantern Village');
  endTurn(s);
  const adj = adjacentFoe(s);
  if (adj && !s.outcome) { s.encounter = forecast(s, adj); say(s, `${adj.name} closes in — intent ${adj.intent}. Choose 1-5, priced above.`); }
  return s;
}

function pickUp(s) {
  const item = regionOf(s).items.find(i => !i.taken && i.x === s.x && i.y === s.y);
  if (!item) return;
  if (s.pack.length >= s.pass.mode.pack) { say(s, `Pack full (${s.pass.mode.pack}). The ${item.gear.name} stays — drop something with X.`); return; }
  item.taken = true; s.pack.push(item.gear);
  say(s, `Gear: ${item.gear.name} — ${item.gear.verb}.`);
}
export function dropLast(s) { const g = s.pack.pop(); if (g) say(s, `Dropped the ${g.name}.`); return s; }
export function eatRation(s) {
  const i = s.pack.findIndex(g => g.kind === 'ration tin');
  if (i < 0) { say(s, 'No ration tin in the pack.'); return s; }
  s.pack.splice(i, 1); s.hp = clamp(s.hp + 6, 0, s.maxHp); s.breath = clamp(s.breath + 4, 0, s.maxBreath);
  say(s, 'Ration eaten: +6 HP, +4 breath.'); endTurn(s); return s;
}

function questTile(s, tile) {
  const q = s.pass.quest;
  if (tile === 'R' && q.kind === 'relic' && !q.done) { q.done = true; say(s, `You lift ${q.target}. Now the hard part: home.`); changePass(s); }
  if (tile === 'S' && q.kind === 'curse' && !q.done) {
    if (!hasGear(s, 'bell hammer')) { say(s, 'A curse stone. Only a bell hammer breaks it — the clue said so.'); return; }
    regionOf(s).grid[s.y][s.x] = ','; q.stonesLeft--;
    say(s, `Stone broken. ${q.stonesLeft} hold ${q.target}.`);
    if (q.stonesLeft <= 0) { q.done = true; say(s, `${q.target} breaks like ice on a lake. Go home.`); changePass(s); }
  }
  if (tile === 'B' && q.kind === 'beast' && s.region === 8 && !q.done) {
    const beast = regionOf(s).foes.find(f => f.alive && f.warden);
    if (beast) { beast.name = q.target; s.encounter = forecast(s, beast); say(s, `${q.target} rises from the summit dark. Wound it and it flees the pass.`); }
  }
}
function completeQuest(s) { s.pass.quest.done = true; say(s, `${s.pass.quest.target} flees the pass. Go home.`); changePass(s); }

// The return journey: the pass is changed, visibly and mechanically.
export function changePass(s) {
  s.returning = true; s.stormRegion = Math.min(s.stormRegion, 6); s.snowLoad = 7;
  for (const r of s.pass.regions) {
    r.changed = true;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const t = r.grid[y][x];
      if (t === '=' && (x + y) % 2 === 0) r.grid[y][x] = 'v';        // bridges break
      if (t === '"' && r.index >= 3) r.grid[y][x] = '*';             // snow covers the low paths
      if (t === '.' && r.index >= 5 && (x * 7 + y) % 11 === 0) r.grid[y][x] = 'D';
    }
    for (const f of r.foes) if (f.alive) { f.x = clamp(f.x - 4, 2, W - 3); } // beasts migrate west, toward you
  }
  say(s, 'THE PASS CHANGES: bridges break, snow covers the low paths, beasts migrate west, the storm turns for home.');
}

function endTurn(s) {
  if (s.outcome) return;
  s.turn++;
  if (s.pass.mode.turnLimit && s.turn > s.pass.mode.turnLimit) return finish(s, false, 'the pass closed behind the storm');
  if (--s.windTurns <= 0) { s.wind = (s.wind + 1) % 4; s.windTurns = 6; say(s, `Wind veers: now from the ${WINDS[s.wind]}.`); }
  if (s.turn % 90 === 0 && s.stormRegion > 0) { s.stormRegion--; say(s, `Storm front reaches region ${s.stormRegion + 1}/9.`); }
  if (s.region >= s.stormRegion) { s.snowLoad = clamp(s.snowLoad + 1, 0, 10); if (!hasGear(s, 'wool layers') && s.turn % 6 === 0) hurt(s, 1, 'storm cold'); }
  else s.snowLoad = clamp(s.snowLoad - (s.turn % 3 === 0 ? 1 : 0), 0, 10);
  if (s.breath < s.maxBreath && bandHere(s) < 50) s.breath++;
  // Foes act on their telegraphed intent.
  for (const f of regionOf(s).foes) {
    if (!f.alive || s.outcome) continue;
    const d = manhattan(f.x, f.y, s.x, s.y);
    // Adjacent foes never free-hit: their retaliation is priced in the
    // encounter forecast, so every point of damage is a chosen price.
    if (d <= 4 && d > 1 && s.turn % 2 === 0) {
      const stepX = Math.sign(s.x - f.x), stepY = Math.sign(s.y - f.y);
      const tryMove = (x, y) => { const t = tileAt(s, x, y); if (t !== '#' && t !== 'v' && t !== '~' && !foeAt(s, x, y)) { f.x = x; f.y = y; return true; } return false; };
      if (Math.abs(s.x - f.x) >= Math.abs(s.y - f.y)) tryMove(f.x + stepX, f.y) || tryMove(f.x, f.y + stepY);
      else tryMove(f.x, f.y + stepY) || tryMove(f.x + stepX, f.y);
    }
  }
}

export function finish(s, won, cause) {
  s.outcome = won ? 'won' : 'dead'; s.cause = cause;
  s.score += won ? 500 + s.hp * 10 + s.pack.length * 15 : s.maxBand * 2;
  say(s, won ? `HOME. ${cause}. Score ${s.score}.` : `DEATH ends the run: ${cause}. Score ${s.score}.`);
}
export function outcomeReport(s) {
  const q = s.pass.quest;
  return [
    `Seed ${s.seed} · mode ${s.pass.mode.name} · quest: ${q.verb.toLowerCase()} ${q.target} (${q.done ? 'done' : 'unfinished'})`,
    `Outcome: ${s.outcome === 'won' ? 'HOME — quest complete' : s.outcome === 'dead' ? 'DEATH' : 'still climbing'} — ${s.cause || 'the pass waits'}`,
    `Turns ${s.turn} · highest band ${s.maxBand}/100 · foes felled ${s.kills} · priced choices made ${s.choicesMade}`,
    `Pack at the end: ${s.pack.map(g => g.name).join(', ') || 'empty'} · score ${s.score}`,
  ];
}

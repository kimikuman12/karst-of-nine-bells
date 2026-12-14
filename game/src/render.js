// render.js — the ASCII pass drawn large: scenic tiles, a readable map,
// and a right panel that prices every ordinary encounter before you commit.
import { REGIONS, MODES, COUNTS } from './data.js';
import { W, H, bandFor } from './world.js';
import { regionOf, bandHere, WINDS } from './engine.js';

const TILE = {
  '.': ['#2e4630', '#9db98a'], '"': ['#243a26', '#5f8f5a'], T: ['#17301f', '#57c46a'],
  ',': ['#3d3648', '#cbbd97'], '*': ['#40597a', '#ffffff'], i: ['#2b5878', '#c9f2ff'],
  v: ['#0a1c33', '#6fd3e7'], '~': ['#14456e', '#8fe3ff'], '=': ['#5a4028', '#ffd76a'],
  '^': ['#2c2c3e', '#aab4cc'], '#': ['#141824', '#4a5878'], H: ['#4a3220', '#ffb84d'],
  O: ['#33415e', '#ffd76a'], B: ['#4a3a20', '#ffe28a'], '+': ['#4a2c1c', '#ff9a4d'],
  S: ['#3a1c44', '#e79aff'], R: ['#54451c', '#fff3a0'], '<': ['#2e4630', '#ffffff'],
  '>': ['#2e4630', '#ffffff'], D: ['#4a6a96', '#ffffff'],
};
const FONT = '"DejaVu Sans Mono", "Courier New", monospace';

function text(ctx, s, x, y, size, color, bold = false, align = 'left') {
  ctx.font = `${bold ? 'bold ' : ''}${size}px ${FONT}`; ctx.fillStyle = color; ctx.textAlign = align;
  ctx.fillText(s, x, y); ctx.textAlign = 'left';
}
function wrap(ctx, s, x, y, maxChars, size, color, lh = size + 5) {
  const words = String(s).split(' '); let line = '', yy = y;
  for (const w of words) {
    if ((line + ' ' + w).trim().length > maxChars) { text(ctx, line.trim(), x, yy, size, color); yy += lh; line = w; }
    else line += ' ' + w;
  }
  if (line.trim()) { text(ctx, line.trim(), x, yy, size, color); yy += lh; }
  return yy;
}
function sky(ctx, top, bottom) {
  const g = ctx.createLinearGradient(0, 0, 0, 720);
  g.addColorStop(0, top); g.addColorStop(1, bottom);
  ctx.fillStyle = g; ctx.fillRect(0, 0, 1280, 720);
}
function distantPeaks(ctx, color) {
  ctx.font = `bold 26px ${FONT}`; ctx.fillStyle = color;
  const rows = ['        /\\              /\\        /\\            /\\     ',
    '       /  \\    /\\      /  \\      /  \\    /\\    /  \\    ',
    '      / /\\ \\  /  \\    / /\\ \\    / /\\ \\  /  \\  / /\\ \\   '];
  rows.forEach((r, i) => ctx.fillText(r, 30 + i * 6, 46 + i * 24));
}

export function draw(ctx, s, view) {
  const meta = regionOf(s).meta;
  sky(ctx, s.returning ? '#101a33' : meta.sky, '#0b101e');
  distantPeaks(ctx, 'rgba(190,220,255,0.35)');
  if (view === 'title') return drawTitle(ctx, s);
  if (view === 'map') return drawMap(ctx, s);
  if (view === 'modes') return drawModes(ctx, s);
  drawPlay(ctx, s);
  if (view === 'help') drawHelp(ctx);
  if (s.outcome) drawOutcome(ctx, s);
}

function drawPlay(ctx, s) {
  const r = regionOf(s), meta = r.meta;
  text(ctx, 'KARST OF NINE BELLS', 18, 34, 26, '#ffffff', true);
  text(ctx, `seed ${s.seed} · region ${s.region + 1}/9 ${meta.name} · band ${bandHere(s)}/100 · turn ${s.turn}`, 18, 58, 15, '#cfe3ff');
  text(ctx, `HP ${Math.max(0, s.hp)}/${s.maxHp}   breath ${s.breath}/${s.maxBreath}   wind ${WINDS[s.wind]}   snow ${s.snowLoad}/10${s.region >= s.stormRegion ? '   STORM HERE' : ''}`, 760, 34, 16, s.region >= s.stormRegion ? '#ffb84d' : '#ffffff', true);
  // Map: 42x24 scenic ASCII tiles.
  const tx = 16, ty = 72, ts = 20;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const t = r.grid[y][x], [bg, fg] = TILE[t] || TILE['.'];
    ctx.fillStyle = bg; ctx.fillRect(tx + x * ts, ty + y * ts, ts - 1, ts - 1);
    text(ctx, t === '.' ? '·' : t, tx + x * ts + 4, ty + y * ts + 16, 16, fg, t === 'B' || t === 'R');
  }
  for (const item of r.items) if (!item.taken)
    text(ctx, item.gear.glyph, tx + item.x * ts + 4, ty + item.y * ts + 16, 16, '#ffe28a', true);
  for (const f of r.foes) if (f.alive) {
    ctx.fillStyle = f.warden ? '#7a1f3d' : '#5e2430';
    ctx.fillRect(tx + f.x * ts, ty + f.y * ts, ts - 1, ts - 1);
    text(ctx, f.glyph, tx + f.x * ts + 4, ty + f.y * ts + 16, 17, '#ffb3ab', true);
  }
  ctx.fillStyle = '#ffd76a'; ctx.beginPath();
  ctx.arc(tx + s.x * ts + 10, ty + s.y * ts + 10, 10, 0, 7); ctx.fill();
  text(ctx, '@', tx + s.x * ts + 4, ty + s.y * ts + 17, 18, '#1a1408', true);
  // Right panel: quest, clue, gear, and the priced encounter.
  const px = 872;
  ctx.fillStyle = 'rgba(8,14,28,0.88)'; ctx.fillRect(px - 8, 66, 400, 490);
  ctx.strokeStyle = meta.accent; ctx.strokeRect(px - 8, 66, 400, 490);
  let y = 92;
  const q = s.pass.quest;
  text(ctx, `QUEST: ${q.verb} ${q.target}`, px, y, 16, '#ffd76a', true); y += 22;
  y = wrap(ctx, s.pass.clue, px, y, 44, 13, '#cfe3ff'); y += 4;
  text(ctx, `Pack ${s.pack.length}/${s.pass.mode.pack}: ${s.pack.map(g => g.kind).join(', ') || 'empty'}`, px, y, 13, '#a8e6a1'); y += 20;
  text(ctx, s.returning ? 'RETURN: the pass has changed.' : `Storm front: region ${Math.min(9, s.stormRegion + 1)}/9`, px, y, 13, '#f2a7c3'); y += 26;
  if (s.encounter) {
    const e = s.encounter;
    text(ctx, `ENCOUNTER: ${e.foe.name} ${e.foe.hp} HP`, px, y, 17, '#ffb3ab', true); y += 21;
    y = wrap(ctx, `Intent ${e.intent}: ${e.note}. Altitude is a weapon — every price is exact.`, px, y, 44, 13, '#ffffff'); y += 4;
    for (const o of e.options) {
      text(ctx, `${o.key} ${o.name}`, px, y, 15, o.disabled ? '#7787a3' : '#ffe28a', true); y += 17;
      y = wrap(ctx, o.detail, px + 14, y, 42, 12.5, o.disabled ? '#7787a3' : '#e8f2ff', 16); y += 3;
    }
  } else {
    text(ctx, 'LEGEND', px, y, 15, '#ffffff', true); y += 20;
    for (const line of ['@ you   w wolf   & warden   O rope anchor', 'v crevasse (rope)   i ice (crampons)', '^ cliff (ice axe)   ~ river   = bridge', 'H village   B bell   + camp   S curse stone',
      'Fight downhill: +1 strike per band above', 'your foe. Knock foes into crevasses.', 'Shout when snow load is 5+ for avalanche.'])
      { text(ctx, line, px, y, 13, '#cfe3ff'); y += 19; }
  }
  // Bottom log + keys.
  ctx.fillStyle = 'rgba(8,14,28,0.88)'; ctx.fillRect(16, 562, 1248, 142);
  let ly = 586;
  for (const line of s.log.slice(-4)) ly = wrap(ctx, line, 28, ly, 118, 14, '#e8f2ff', 18);
  text(ctx, 'Move WASD/arrows · 1-5 priced choice · E ration · X drop · M nine-region map · N modes · ? help · R new seed', 28, 694, 13, '#8fb4dd');
}

function drawTitle(ctx, s) {
  text(ctx, 'KARST OF NINE BELLS', 640, 150, 54, '#ffffff', true, 'center');
  text(ctx, 'Altitude is a weapon. Rope, wind and crevasse price every ordinary fight.', 640, 190, 19, '#ffd76a', false, 'center');
  const art = ['                 /\\', '                /  \\        *  *', '               / /\\ \\     T  T  T', '          /\\  / /  \\ \\   H  H   ~ ~', '         /  \\/ / @  \\ \\  H  +  ~', '        /____\\/______\\_\\________'];
  art.forEach((r, i) => text(ctx, r, 430, 250 + i * 30, 24, i < 2 ? '#ffffff' : '#9fd8ff', true));
  text(ctx, `9 regions · 100 altitude bands · ${COUNTS.modes} modes · ${COUNTS.species} species · ${COUNTS.gear} gear · ${COUNTS.wardens} wardens`, 640, 470, 18, '#cfe3ff', true, 'center');
  text(ctx, `Seed ${s.seed} — quest: ${s.pass.quest.verb.toLowerCase()} ${s.pass.quest.target}`, 640, 505, 16, '#a8e6a1', false, 'center');
  text(ctx, 'ENTER climb · M map · N modes · ? help', 640, 560, 18, '#ffffff', true, 'center');
  text(ctx, 'Original ASCII art and code; no external assets.', 640, 680, 13, '#8fb4dd', false, 'center');
}

function drawMap(ctx, s) {
  text(ctx, 'THE NINE-REGION PASS', 640, 70, 36, '#ffffff', true, 'center');
  text(ctx, `seed ${s.seed} · quest: ${s.pass.quest.verb.toLowerCase()} ${s.pass.quest.target} · storm at region ${Math.min(9, s.stormRegion + 1)}`, 640, 102, 16, '#ffd76a', false, 'center');
  REGIONS.forEach((r, i) => {
    const x = 60 + i * 132, peak = 300 - i * 16;
    ctx.strokeStyle = r.accent; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x, 430); ctx.lineTo(x + 55, peak); ctx.lineTo(x + 110, 430); ctx.stroke();
    text(ctx, i === s.region ? '@' : String(i + 1), x + 48, peak - 14, 24, i === s.region ? '#ffd76a' : '#ffffff', true);
    wrap(ctx, r.name, x, 458, 13, 14, r.accent, 17);
    text(ctx, `band ${bandFor(i, 20, 12)}`, x, 512, 12, '#8fb4dd');
    if (s.pass.regions[i].changed) text(ctx, 'CHANGED', x, 532, 12, '#f2a7c3', true);
  });
  text(ctx, 'Lantern Village -> Pine Steps -> River Braid -> Scree Choir -> Crevasse Teeth -> Wind Gallery -> Icefall -> Bell Shrine -> Summit Maw', 640, 585, 14, '#cfe3ff', false, 'center');
  text(ctx, `${COUNTS.modes} modes · ${COUNTS.species} species · ${COUNTS.gear} gear · ${COUNTS.wardens} wardens · 100 bands — M or ENTER back`, 640, 650, 16, '#ffffff', true, 'center');
}

function drawModes(ctx, s) {
  text(ctx, 'SEVEN WAYS UP', 640, 80, 36, '#ffffff', true, 'center');
  MODES.forEach((m, i) => {
    const y = 140 + i * 68;
    ctx.fillStyle = i === s.modeIdx ? 'rgba(255,215,106,0.16)' : 'rgba(8,14,28,0.7)';
    ctx.fillRect(240, y - 28, 800, 56);
    text(ctx, `${i + 1} ${m.name}`, 270, y, 20, i === s.modeIdx ? '#ffd76a' : '#ffffff', true);
    text(ctx, m.rule, 270, y + 24, 14, '#cfe3ff');
  });
  text(ctx, 'Press 1-7 to start that mode on this seed · ENTER back', 640, 680, 15, '#8fb4dd', false, 'center');
}

function drawHelp(ctx) {
  ctx.fillStyle = 'rgba(5,10,20,0.94)'; ctx.fillRect(300, 110, 680, 500);
  ctx.strokeStyle = '#ffd76a'; ctx.strokeRect(300, 110, 680, 500);
  let y = 160;
  text(ctx, 'HOW TO CLIMB', 640, y, 30, '#ffffff', true, 'center'); y += 44;
  for (const line of ['Cross 9 seeded regions. One quest per seed:', 'recover a relic, break a curse, or drive out a beast.',
    'The elder clue is always true. Gear gates danger:', 'rope crosses crevasses, crampons hold ice,', 'an ice axe climbs cliffs, a bell hammer breaks stones.',
    'Ordinary encounters price 5 exact options:', 'strike downhill, rope-swing into crevasses,', 'shout avalanches, drop your pack, or brace.',
    'Finish the quest and the pass changes behind you:', 'bridges break, snow covers paths, beasts migrate.', 'Come home to the village. Death ends the run.'])
    { text(ctx, line, 640, y, 17, '#e8f2ff', false, 'center'); y += 28; }
}

function drawOutcome(ctx, s) {
  ctx.fillStyle = 'rgba(5,10,20,0.92)'; ctx.fillRect(240, 150, 800, 420);
  ctx.strokeStyle = s.outcome === 'won' ? '#ffd76a' : '#ff8a7a'; ctx.lineWidth = 3; ctx.strokeRect(240, 150, 800, 420);
  text(ctx, s.outcome === 'won' ? 'HOME — THE BELLS RING' : 'DEATH ON THE PASS', 640, 220, 38, '#ffffff', true, 'center');
  let y = 275;
  y = wrap(ctx, s.cause, 340, y, 62, 17, '#ffd76a', 23); y += 10;
  for (const line of [`Turns ${s.turn} · highest band ${s.maxBand}/100 · foes felled ${s.kills}`,
    `Priced choices made ${s.choicesMade} · score ${s.score}`,
    `Pack: ${s.pack.map(g => g.name).join(', ') || 'empty'}`])
    { text(ctx, line, 640, y, 16, '#e8f2ff', false, 'center'); y += 30; }
  text(ctx, 'R climb a new seed · ENTER title', 640, 520, 16, '#8fb4dd', false, 'center');
  text(ctx, 'Original ASCII art and code; no external assets.', 640, 545, 12, '#8fb4dd', false, 'center');
}

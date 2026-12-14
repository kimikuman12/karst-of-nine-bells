// main.js — input, views, and deterministic scene presets (?scene=hero|map|storm)
// so screenshots are real renders of this game's own code and state.
import { createRun, move, applyChoice, dropLast, eatRation, forecast, changePass } from './engine.js';
import { draw } from './render.js';
import { GEAR } from './data.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
let seed = params.get('seed') || 'nine-bells-7';
let state = createRun(seed, Number(params.get('mode') || 0));
let view = 'title';

function heroScene() {
  // Region 5, Crevasse Teeth: @ above a ridge wolf, anchor near, snow loaded.
  state = createRun('nine-bells-7', 0);
  state.region = 4; state.x = 24; state.y = 10; state.hp = 17; state.breath = 13;
  state.turn = 68; state.snowLoad = 6; state.wind = 1;
  state.pack = ['rope', 'crampons', 'ice axe', 'ration tin'].map(k => GEAR.find(g => g.kind === k && g.power === 3));
  const r = state.pass.regions[4];
  r.grid[10][27] = 'O'; r.grid[12][26] = 'v'; r.grid[13][26] = 'v'; r.grid[11][26] = 'v';
  const wolf = r.foes[0] || { alive: true };
  Object.assign(wolf, { name: 'alpha ridge wolf', glyph: 'w', hp: 13, maxHp: 13, atk: 4, intent: 'lunge', note: 'lunges 2 tiles downhill', x: 25, y: 11, alive: true, warden: false });
  if (!r.foes.includes(wolf)) r.foes.push(wolf);
  state.encounter = forecast(state, wolf);
  state.log = ['Wind veers: now from the east.', 'Alpha ridge wolf closes in — intent lunge. Choose 1-5, priced above.'];
  view = 'play';
}
function stormScene() {
  state = createRun('nine-bells-7', 0);
  state.region = 2; state.x = 20; state.y = 11; state.hp = 11; state.breath = 9; state.turn = 214;
  state.pack = ['rope', 'lantern', 'wool layers'].map(k => GEAR.find(g => g.kind === k && g.power === 3));
  state.pass.quest.done = true;
  changePass(state);
  state.log = ['THE PASS CHANGES: bridges break, snow covers the low paths, beasts migrate west.',
    'Storm front reaches region 3/9. Lantern Village lights below — get home.'];
  view = 'play';
}
const scene = params.get('scene');
if (scene === 'hero') heroScene();
else if (scene === 'storm') stormScene();
else if (scene === 'map') { state.region = 4; view = 'map'; }

function render() { draw(ctx, state, view); }
render();

const DIRS = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0],
  w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0], k: [0, -1], j: [0, 1], h: [-1, 0], l: [1, 0] };
addEventListener('keydown', e => {
  const key = e.key;
  if (view === 'title' && key === 'Enter') view = 'play';
  else if (key === 'm' || key === 'M') view = view === 'map' ? 'play' : 'map';
  else if (key === 'n' || key === 'N') view = view === 'modes' ? 'play' : 'modes';
  else if (key === '?') view = view === 'help' ? 'play' : 'help';
  else if (view === 'modes' && /^[1-7]$/.test(key)) { state = createRun(seed, Number(key) - 1); view = 'play'; }
  else if (key === 'r' || key === 'R') { seed = 'seed-' + Math.floor(Math.random() * 1e6); state = createRun(seed, state.modeIdx); view = 'play'; }
  else if (view === 'play' && state.encounter && /^[1-5]$/.test(key)) applyChoice(state, Number(key) - 1);
  else if (view === 'play' && DIRS[key]) { move(state, ...DIRS[key]); e.preventDefault(); }
  else if (view === 'play' && (key === 'e' || key === 'E')) eatRation(state);
  else if (view === 'play' && (key === 'x' || key === 'X')) dropLast(state);
  else if (view === 'play' && key === '.') move(state, 0, 0);
  else if (key === 'Enter') view = view === 'play' ? 'title' : 'play';
  render();
});
canvas.addEventListener('click', e => {
  const rect = canvas.getBoundingClientRect();
  const x = (e.clientX - rect.left) * 1280 / rect.width, y = (e.clientY - rect.top) * 720 / rect.height;
  if (view !== 'play') { view = 'play'; render(); return; }
  const tx = Math.floor((x - 16) / 20), ty = Math.floor((y - 72) / 20);
  const dx = Math.sign(tx - state.x), dy = Math.sign(ty - state.y);
  if (Math.abs(tx - state.x) + Math.abs(ty - state.y) === 1) move(state, dx, dy);
  render();
});

// data.js — the quantified breadth matrices, generated for real:
// 9 regions x 100 altitude bands, 7 modes, 96 species (12 families x 8 forms),
// 72 gear (12 kinds x 6 tiers), 36 wardens (9 regions x 4 forms), 3 quest kinds.

export const REGIONS = [
  { name: 'Lantern Village', biome: 'village', sky: '#1b2a4a', ground: '#24351f', accent: '#ffb84d', blurb: 'Warm windows. The elder keeps the true clue.' },
  { name: 'Pine Steps', biome: 'forest', sky: '#16283e', ground: '#1d3320', accent: '#7fd08a', blurb: 'A stair of pines; wolves hunt the switchbacks.' },
  { name: 'River Braid', biome: 'river', sky: '#14304a', ground: '#20382c', accent: '#6fd3e7', blurb: 'Three channels, one rope bridge, wet stone.' },
  { name: 'Scree Choir', biome: 'scree', sky: '#2a2a44', ground: '#3a3348', accent: '#d8c9a3', blurb: 'Loose stone sings before it slides.' },
  { name: 'Crevasse Teeth', biome: 'crevasse', sky: '#1a2f52', ground: '#274058', accent: '#bfe9ff', blurb: 'Blue slots in the ice. Rope or fall.' },
  { name: 'Wind Gallery', biome: 'wind', sky: '#33264d', ground: '#3c3358', accent: '#f2a7c3', blurb: 'Wind veers every six turns and bends stones.' },
  { name: 'The Icefall', biome: 'ice', sky: '#173a5e', ground: '#2b5878', accent: '#e8fbff', blurb: 'Frozen falls. Crampons or crawl.' },
  { name: 'Bell Shrine', biome: 'shrine', sky: '#3a2440', ground: '#46324a', accent: '#ffd76a', blurb: 'Nine bells; the eighth still rings itself.' },
  { name: 'Summit Maw', biome: 'summit', sky: '#0e1e3e', ground: '#33506e', accent: '#ffffff', blurb: 'Thin air, white dark, the quest waits here.' },
];

export const MODES = [
  { name: 'Expedition', rule: 'The pass as written: one quest, home by dark.', storm: 0, pack: 8, hp: 24, turnLimit: 0 },
  { name: 'Storm Season', rule: 'The storm front starts two regions closer.', storm: 2, pack: 8, hp: 24, turnLimit: 0 },
  { name: 'Night Bells', rule: 'Lantern light only; bells mark the route.', storm: 0, pack: 7, hp: 22, turnLimit: 0 },
  { name: 'Rope Solo', rule: 'Pack of four. Every gram is a decision.', storm: 0, pack: 4, hp: 24, turnLimit: 0 },
  { name: 'Beast Hunt', rule: 'Quest is always the beast; packs run larger.', storm: 0, pack: 8, hp: 26, turnLimit: 0 },
  { name: 'Relic Race', rule: 'Home in 420 turns or the pass closes.', storm: 1, pack: 8, hp: 24, turnLimit: 420 },
  { name: 'Curse Winter', rule: 'Quest is always the curse; snow loads fast.', storm: 1, pack: 8, hp: 22, turnLimit: 0 },
];

// 12 families, each with a telegraphed intent the forecast prices exactly.
export const FAMILIES = [
  { name: 'ridge wolf', glyph: 'w', hp: 9, atk: 3, intent: 'lunge', habitat: [1, 2, 3], note: 'lunges 2 tiles downhill' },
  { name: 'scree goat', glyph: 'g', hp: 8, atk: 2, intent: 'push', habitat: [3, 4], note: 'butts you one tile downhill' },
  { name: 'ice wraith', glyph: 'W', hp: 11, atk: 4, intent: 'chill', habitat: [6, 7, 8], note: 'drains breath, not blood' },
  { name: 'bell moth', glyph: 'm', hp: 5, atk: 2, intent: 'steal', habitat: [7, 8], note: 'steals a shiny gear item' },
  { name: 'crevasse eel', glyph: 'e', hp: 10, atk: 4, intent: 'drag', habitat: [4, 5], note: 'drags you toward the slot' },
  { name: 'storm crow', glyph: 'c', hp: 6, atk: 2, intent: 'circle', habitat: [5, 6, 8], note: 'circles, strikes with the wind' },
  { name: 'pine boar', glyph: 'b', hp: 13, atk: 4, intent: 'charge', habitat: [1, 2], note: 'charges in a straight line' },
  { name: 'river otter-thief', glyph: 'o', hp: 7, atk: 1, intent: 'steal', habitat: [2], note: 'wants your rations' },
  { name: 'snow leopard', glyph: 'L', hp: 14, atk: 5, intent: 'pounce', habitat: [6, 7, 8], note: 'pounces from white dark' },
  { name: 'curse acolyte', glyph: 'a', hp: 10, atk: 3, intent: 'hex', habitat: [7, 8], note: 'hexes gear until the bell rings' },
  { name: 'wind harrier', glyph: 'h', hp: 8, atk: 3, intent: 'gust', habitat: [5, 6], note: 'rides the veer, +2 with wind' },
  { name: 'maw hound', glyph: 'H', hp: 16, atk: 5, intent: 'guard', habitat: [8], note: 'guards the quest ground' },
];
export const FORMS = [
  { prefix: 'young', hp: -2, atk: 0 }, { prefix: 'lean', hp: 0, atk: 0 },
  { prefix: 'scarred', hp: 2, atk: 1 }, { prefix: 'old', hp: 3, atk: 0 },
  { prefix: 'alpha', hp: 4, atk: 1 }, { prefix: 'pale', hp: 1, atk: 1 },
  { prefix: 'iron', hp: 6, atk: 0 }, { prefix: 'named', hp: 5, atk: 2 },
];
export const SPECIES = FAMILIES.flatMap((f, fi) => FORMS.map((form, vi) => ({
  id: fi * 8 + vi, name: `${form.prefix} ${f.name}`, glyph: f.glyph,
  hp: Math.max(3, f.hp + form.hp), atk: f.atk + form.atk,
  intent: f.intent, habitat: f.habitat, note: f.note, family: f.name,
}))); // 96 species

// 12 gear kinds: each one is a verb that gates a danger, not a stat sticker.
export const GEAR_KINDS = [
  { kind: 'rope', glyph: '=', gate: 'crevasse', verb: 'cross crevasses, rope-swing foes' },
  { kind: 'crampons', glyph: ':', gate: 'ice', verb: 'walk ice without sliding' },
  { kind: 'ice axe', glyph: '/', gate: 'cliff', verb: 'climb cliff tiles, +2 strike' },
  { kind: 'lantern', glyph: '!', gate: 'dark', verb: 'see wraiths, burn curse-mist' },
  { kind: 'bell hammer', glyph: 'T', gate: 'curse', verb: 'break curse stones' },
  { kind: 'snowshoes', glyph: '_', gate: 'deepsnow', verb: 'deep snow costs no breath' },
  { kind: 'wind cloak', glyph: ')', gate: 'wind', verb: 'wind never pushes you' },
  { kind: 'ration tin', glyph: '%', gate: 'hunger', verb: 'eat: +6 HP, +4 breath' },
  { kind: 'pitons', glyph: 'i', gate: 'anchor', verb: 'place a rope anchor anywhere' },
  { kind: 'flare', glyph: '*', gate: 'beast', verb: 'drive beasts back 3 tiles' },
  { kind: 'wool layers', glyph: '[', gate: 'cold', verb: 'storm tiles cost no HP' },
  { kind: 'summit flag', glyph: 'F', gate: 'score', verb: 'plant it: +150 score, bell rings' },
];
export const GEAR_TIERS = ['worn', 'sturdy', 'oiled', 'silvered', 'masterwork', 'bell-blessed'];
export const GEAR = GEAR_KINDS.flatMap((g, gi) => GEAR_TIERS.map((tier, ti) => ({
  id: gi * 6 + ti, kind: g.kind, glyph: g.glyph, gate: g.gate, verb: g.verb,
  tier, name: `${tier} ${g.kind}`, power: ti + 1,
}))); // 72 gear

const WARDEN_FORMS = ['the Tollkeeper', 'the Veiled', 'the Twice-Rung', 'the Last Lantern'];
export const WARDENS = REGIONS.flatMap((r, ri) => WARDEN_FORMS.map((form, fi) => ({
  id: ri * 4 + fi, region: ri, name: `${r.name.split(' ')[0]} Warden, ${form}`,
  glyph: '&', hp: 18 + ri * 3 + fi * 2, atk: 4 + Math.floor(ri / 2) + (fi === 3 ? 1 : 0),
}))); // 36 wardens

export const QUESTS = [
  { kind: 'relic', verb: 'Recover', targets: ['the Ninth Bell Clapper', 'the Sun Compass', 'the First Rope', 'the Glacier Heart'] },
  { kind: 'curse', verb: 'Break', targets: ['the Hush Curse', 'the White Silence', 'the Bell-Thief Curse', 'the Frozen Name'] },
  { kind: 'beast', verb: 'Drive out', targets: ['Old Maw', 'the Lantern-Eater', 'Mother Crevasse', 'the Ninth Wolf'] },
];
export const LANDMARKS = ['a leaning pine', 'a blue crevasse', 'a rope anchor', 'a frozen fall', 'a bell post', 'a stone cairn', 'a lit window', 'a split boulder'];
export const COUNTS = { regions: 9, bands: 100, modes: MODES.length, species: SPECIES.length, gear: GEAR.length, wardens: WARDENS.length, quests: QUESTS.length };

// Bricking It: the brick kits, the levels, and the random model maker.
// To change the kit, edit KITS. To change difficulty, edit LEVELS.
const KITS = {
  // Bricks per player, for EACH colour: [width, length, how many]
  lego:  { name: 'Lego',  perColour: [[2, 4, 1], [2, 2, 2], [1, 4, 1], [1, 2, 1]] },
  duplo: { name: 'Duplo', perColour: [[2, 4, 1], [2, 2, 2]] },
};
const COLOURS = {
  red:    '#d2201c',
  blue:   '#0a5cb8',
  yellow: '#ffc814',
  green:  '#1f8f3a',
};
// view: free = turn it any way, memory = shown briefly, then hidden
// hang: whether bricks may hang underneath others. seconds: timer (never used for Duplo)
const LEVELS = {
  little:   { name: 'Little ones', kits: ['duplo'],         min: 3,  max: 5,  view: 'free',   match: false, hang: false, seconds: 0 },
  easy:     { name: 'Easy',        kits: ['lego', 'duplo'], min: 5,  max: 8,  view: 'free',   match: false, hang: false, seconds: 30 },
  medium:   { name: 'Medium',      kits: ['lego', 'duplo'], min: 9,  max: 14, view: 'free',   match: false, hang: true,  seconds: 45 },
  hard:     { name: 'Hard',        kits: ['lego'],          min: 15, max: 20, view: 'free',   match: true,  hang: true,  seconds: 60 },
  fiendish: { name: 'Fiendish',    kits: ['lego', 'duplo'], min: 6,  max: 8,  view: 'memory', match: true,  hang: false, seconds: 45 },
};

// The set models shown on the opening and setup screens: [bricks, seed]. Change a seed for a different model.
const SHOWPIECES = {
  lego:  { easy: [7, 96], medium: [12, 567], hard: [18, 1161], fiendish: [8, 1053] },
  duplo: { little: [4, 308], easy: [7, 86], medium: [11, 1432], fiendish: [8, 474] },
};
function seeded(n) {                                    // the same number always gives the same model
  return () => {
    n = n + 0x6D2B79F5 | 0;
    let t = Math.imul(n ^ n >>> 15, 1 | n);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

function kitBricks(kit) {
  const out = [];
  for (const c of Object.keys(COLOURS))
    for (const [w, d, n] of KITS[kit].perColour)
      for (let i = 0; i < n; i++) out.push({ w, d, c });
  return out;
}

const cellKey = (x, y, z) => x + ',' + y + ',' + z;
function cellsOf(b) {
  const out = [];
  for (let i = 0; i < b.w; i++) for (let j = 0; j < b.d; j++) out.push([b.x + i, b.z + j]);
  return out;
}

/* Makes one model from the kit (its name, or a list of the bricks to hand). Bricks are whole studs on the grid, studs up,
   in quarter turns. Each new brick must have a clear straight path down onto the
   model, or up from beneath it, so the order they are added is always a way
   to build it for real. Every brick is held by at least two studs. */
function makeModel(kit, count, hang, rand = Math.random) {
  for (let attempt = 0; attempt < 400; attempt++) {
    const m = tryModel(kit, count, hang, rand);
    if (m) return m;
  }
  throw new Error('No model found');
}

function shuffle(a, rand) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function tryModel(kit, count, hang, rand) {
  const bag = shuffle(typeof kit === 'string' ? kitBricks(kit) : [...kit], rand).slice(0, count);
  const big = bag.findIndex(b => b.w * b.d >= 4);
  if (big > 0) [bag[0], bag[big]] = [bag[big], bag[0]];
  const grid = new Map(), placed = [];
  const lowness = rand() * 0.9, spread = rand() * 0.5 - 0.1;   // the model's "personality"
  const maxHeight = Math.min(8, 2 + Math.ceil(count / 2.5));
  const put = b => { placed.push(b); for (const [x, z] of cellsOf(b)) grid.set(cellKey(x, b.y, z), b); };
  const turn = b => rand() < 0.5 ? { ...b } : { ...b, w: b.d, d: b.w };
  put({ ...turn(bag[0]), x: 0, y: 0, z: 0 });

  for (const raw of bag.slice(1)) {
    const options = [];
    for (const t of raw.w === raw.d ? [raw] : [raw, { ...raw, w: raw.d, d: raw.w }]) {
      const seen = new Set();
      for (const p of placed) for (const dir of [1, -1]) {
        const y = p.y + dir;
        if (y < 0 || y >= maxHeight) continue;
        if (dir < 0 && y > 0 && !hang) continue;
        for (let x = p.x - t.w + 1; x < p.x + p.w; x++) for (let z = p.z - t.d + 1; z < p.z + p.d; z++) {
          const k = dir + '|' + cellKey(x, y, z);
          if (seen.has(k)) continue;
          seen.add(k);
          const b = { ...t, x, y, z }, cells = cellsOf(b);
          let ok = true, held = 0, same = 0;
          for (const [cx, cz] of cells) {
            for (let yy = y; dir > 0 ? yy < maxHeight : yy >= 0; yy += dir)
              if (grid.has(cellKey(cx, yy, cz))) { ok = false; break; }
            if (!ok) break;
            const j = grid.get(cellKey(cx, y - dir, cz));
            if (j) { held++; if (j.c === b.c) same++; }
            for (const [ax, az] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
              const s = grid.get(cellKey(cx + ax, y, cz + az));
              if (s && s.c === b.c) same++;
            }
          }
          if (!ok || held < 2) continue;
          let weight = Math.exp(-lowness * y + spread * Math.hypot(x, z) * 0.5);
          if (held === cells.length) weight *= 0.35;           // neat stacking is dull
          if (same) weight *= 0.15;                            // keep colours apart
          if (dir < 0) weight *= y > 0 ? 0.5 : 1.5;            // legs good, danglers rarer
          options.push([weight, b]);
        }
      }
    }
    if (!options.length) return null;
    let r = rand() * options.reduce((s, o) => s + o[0], 0), pick = options[options.length - 1][1];
    for (const [w, b] of options) if ((r -= w) <= 0) { pick = b; break; }
    put(pick);
  }
  const height = Math.max(...placed.map(b => b.y)) + 1;
  if (height < 2 || !stands(placed) || !allVisible(placed, grid)) return null;
  return placed;
}

// Does it stand up? Its centre of gravity must be comfortably inside its footprint.
function stands(bricks) {
  let m = 0, cx = 0, cz = 0;
  const pts = [];
  for (const b of bricks) {
    const a = b.w * b.d;
    m += a; cx += a * (b.x + b.w / 2); cz += a * (b.z + b.d / 2);
    if (b.y === 0) pts.push([b.x, b.z], [b.x + b.w, b.z], [b.x, b.z + b.d], [b.x + b.w, b.z + b.d]);
  }
  cx /= m; cz /= m;
  for (let i = 0; i < 48; i++) {
    const a = i / 48 * Math.PI * 2, ux = Math.cos(a), uz = Math.sin(a);
    const edge = Math.max(...pts.map(p => p[0] * ux + p[1] * uz));
    if (edge - (cx * ux + cz * uz) < 0.4) return false;
  }
  return true;
}

// Can every brick be seen from the front, back, left, right or top?
function allVisible(bricks, grid) {
  const xs = bricks.flatMap(b => [b.x, b.x + b.w]), zs = bricks.flatMap(b => [b.z, b.z + b.d]);
  const reach = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs), 9);
  const dirs = [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, 1, 0]];
  return bricks.every(b => cellsOf(b).some(([x, z]) => dirs.some(([dx, dy, dz]) => {
    for (let i = 1; i <= reach; i++) {
      const o = grid.get(cellKey(x + dx * i, b.y + dy * i, z + dz * i));
      if (o) { if (o !== b) return false; }
    }
    return true;
  })));
}

if (typeof module !== 'undefined') module.exports = { KITS, COLOURS, LEVELS, SHOWPIECES, seeded, kitBricks, makeModel };

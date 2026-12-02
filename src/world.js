import { BARKEEP_RUMORS, MAGIC_BONUSES, ENEMY_TYPES, HEADGEAR, MAX_ITEM_LEVEL, SHOES, WEAPONS, itemLevel, playerLuck } from './content.js?v=22';
import { TILE, FINAL_DEPTH, dist, pick, rand, randInt } from './util.js?v=22';

export const T = { WALL: 0, FLOOR: 1, PILLAR: 2, BAR: 3, FIRE: 4, DOWN: 5, UP: 6, BOARD: 7 };
const WALKABLE = new Set([T.FLOOR, T.DOWN, T.UP]);
const CARDINAL_STEPS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const center = (tx, ty) => ({ x: (tx + 0.5) * TILE, y: (ty + 0.5) * TILE });

function catAt(x, y, sprite, name) {
  return { x, y, vx: 0, vy: 0, sprite, moveT: rand(1, 1.5), petCd: 0, name };
}

function rollVampireMerchantOffer() {
  const roll = Math.random();
  if (roll < 0.50) {
    const pickItem = pick([
      { kind: 'weapon', id: 'mudmud', name: 'MUD MUD SAHUR' },
      { kind: 'weapon', id: 'crossbow', name: 'REPEATER' },
      { kind: 'elixir', id: 'elixir', name: 'MYSTERY ELIXIR' }
    ]);
    return { ...pickItem, cost: 4 };
  }
  if (roll < 0.80) {
    const pool = [
      ...Object.values(HEADGEAR).filter(g => !g.bossOnly).map(g => ({ kind: 'gear', id: g.id, name: g.name })),
      ...Object.values(SHOES).map(s => ({ kind: 'shoes', id: s.id, name: s.name }))
    ];
    return { ...pick(pool), cost: 5 };
  }
  if (roll < 0.90) {
    const pickItem = pick([
      { kind: 'weapon', id: 'colt', name: 'STEAM COLT' },
      { kind: 'weapon', id: 'laser', name: 'STRAY LASER' },
      { kind: 'weapon', id: 'ghostraffe', name: 'GHOSTRAFFE' }
    ]);
    return { ...pickItem, cost: 8 };
  }
  const pickItem = pick([
    { kind: 'weapon', id: 'katana', name: 'KATANA' },
    { kind: 'weapon', id: 'flame', name: 'FLAME SWORD' },
    { kind: 'weapon', id: 'vampire', name: 'VAMPIRE BLADE' },
    { kind: 'weapon', id: 'icehammer', name: 'ICE HAMMER' },
    { kind: 'weapon', id: 'bow', name: 'MAGIC ARROW' },
    { kind: 'weapon', id: 'grass', name: 'GRASS SWORD' },
    { kind: 'lamp', id: 'lamp', name: 'BRASS LAMP' }
  ]);
  return { ...pickItem, cost: 6 };
}

export function createTavernFloor() {
  const w = 17, h = 13;
  const grid = Array.from({ length: h }, () => Array(w).fill(T.WALL));
  for (let y = 2; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) grid[y][x] = T.FLOOR;
  }
  for (let x = 2; x <= 7; x++) grid[4][x] = T.BAR;
  grid[2][12] = grid[2][13] = T.FIRE;
  grid[2][9] = T.BOARD;
  grid[8][4] = grid[8][12] = T.PILLAR;
  grid[10][8] = T.DOWN;

  return {
    depth: 0, w, h, grid, poisonPools: [], treasureFountains: [],
    iceTimers: new Float32Array(w * h), iceStyle: new Uint8Array(w * h), hasIce: false,
    torches: [
      { x: 3.5 * TILE, y: 2.2 * TILE },
      { x: 12.5 * TILE, y: 2.3 * TILE },
      { x: 8.5 * TILE, y: 10.2 * TILE }
    ],
    pipes: [],
    cats: [
      catAt(5.5 * TILE, 7.5 * TILE, 'cat_orange', 'Marmalade'),
      catAt(11.5 * TILE, 6.5 * TILE, 'cat_tux', 'Cinder')
    ],
    props: [
      { type: 'barrel', ...center(2, 9), hp: 1 },
      { type: 'barrel', ...center(14, 9), hp: 1 }
    ],
    pickups: [],
    enemies: [],
    barkeep: { x: 4.5 * TILE, y: 3.0 * TILE, rumor: pick(BARKEEP_RUMORS) },
    merchant: { x: 13.5 * TILE, y: 4.5 * TILE, offer: rollVampireMerchantOffer(), sold: false },
    scholar: { x: 2.5 * TILE, y: 6.5 * TILE },
    spawnUp: { x: 8.5 * TILE, y: 7.2 * TILE },
    spawnDown: { x: 8.5 * TILE, y: 9.6 * TILE },
    stairsDownPos: center(8, 10),
    stairsUpPos: null,
    stairsOpen: true,
    initialFoes: 0
  };
}

export function generateDungeonFloor(depth, player = null, scrollTargetFloor = null, snailTargetFloor = null, gravelordTargetFloor = null) {
  const w = 34 + Math.min(8, depth);
  const h = 26 + Math.min(6, depth);
  const grid = Array.from({ length: h }, () => Array(w).fill(T.WALL));
  const rooms = [];
  const targetRooms = 6 + Math.min(4, Math.floor(depth / 2));

  function addRoom(x, y, width, height) {
    rooms.push({ x, y, w: width, h: height, cx: x + Math.floor(width / 2), cy: y + Math.floor(height / 2) });
  }
  for (let attempts = 0; rooms.length < targetRooms && attempts < 140; attempts++) {
    const rw = randInt(5, 9), rh = randInt(5, 7);
    const rx = randInt(2, w - rw - 3), ry = randInt(3, h - rh - 3);
    const overlap = rooms.some(room =>
      rx < room.x + room.w + 2 && rx + rw + 2 > room.x &&
      ry < room.y + room.h + 2 && ry + rh + 2 > room.y
    );
    if (!overlap) addRoom(rx, ry, rw, rh);
  }
  if (rooms.length < 2) {
    rooms.length = 0;
    addRoom(3, 4, 7, 6);
    addRoom(w - 11, h - 10, 7, 6);
  }

  rooms.forEach((room, index) => {
    for (let y = room.y; y < room.y + room.h; y++) {
      for (let x = room.x; x < room.x + room.w; x++) grid[y][x] = T.FLOOR;
    }
    if (index > 0 && room.w >= 7 && room.h >= 6 && Math.random() < 0.65) {
      for (const x of [room.x + 1, room.x + room.w - 2]) {
        for (const y of [room.y + 1, room.y + room.h - 2]) grid[y][x] = T.PILLAR;
      }
    }
  });

  // Carve after placing pillars so the room entrances stay open.
  function connectRooms(a, b, width) {
    let x = a.cx, y = a.cy;
    while (x !== b.cx) {
      grid[y][x] = T.FLOOR;
      if (width === 2) grid[y + 1][x] = T.FLOOR;
      x += Math.sign(b.cx - x);
    }
    while (y !== b.cy) {
      grid[y][x] = T.FLOOR;
      if (width === 2) grid[y][x + 1] = T.FLOOR;
      y += Math.sign(b.cy - y);
    }
  }
  for (let i = 1; i < rooms.length; i++) connectRooms(rooms[i - 1], rooms[i], 2);
  if (rooms.length > 3) connectRooms(rooms[0], rooms.at(-1), 1);

  const start = rooms[0];
  const end = rooms.reduce((farthest, room) =>
    dist(start.cx, start.cy, room.cx, room.cy) > dist(start.cx, start.cy, farthest.cx, farthest.cy) ? room : farthest
  );
  const isVault = depth === FINAL_DEPTH;
  grid[start.cy][start.cx] = T.UP;
  if (!isVault) grid[end.cy][end.cx] = T.DOWN;
  const stairsUpPos = center(start.cx, start.cy);
  const stairsDownPos = isVault ? null : center(end.cx, end.cy);
  const spawnUp = center(start.cx, start.cy + 1);
  const spawnDown = center(end.cx, end.cy + 1);
  const pickups = isVault ? [{ kind: 'reliquary', ...center(end.cx, end.cy), bob: 0 }] : [];
  const torches = [], pipes = [], props = [], cats = [], enemies = [];
  const spawnTiles = [];
  const enemyTiles = [];

  rooms.forEach((room, index) => {
    const { x, y, w: width, h: height, cx, cy } = room;
    const sites = [];
    for (let ty = y + 1; ty < y + height - 1; ty++) {
      for (let tx = x + 1; tx < x + width - 1; tx++) {
        if (grid[ty][tx] !== T.FLOOR || (tx === cx && ty === cy)) continue;
        if ((room === start || room === end) && tx === cx && ty === cy + 1) continue;
        const point = center(tx, ty);
        sites.push(point);
        spawnTiles.push(point);
        if (index > 0) enemyTiles.push(point);
      }
    }

    torches.push({ x: (x + 1.5) * TILE, y: (y - 0.1) * TILE });
    if (width >= 7) torches.push({ x: (x + width - 1.5) * TILE, y: (y - 0.1) * TILE });
    if (Math.random() < 0.75) {
      pipes.push({ x: (x + 1) * TILE, y: (y - 0.65) * TILE, len: (width - 2) * TILE });
    }

    const barrelSites = [...sites];
    const chestSite = center(cx, y + 1);
    if (index === 1 || (index === rooms.length - 2 && Math.random() < 0.7)) {
      const chestIndex = barrelSites.findIndex(site => site.x === chestSite.x && site.y === chestSite.y);
      if (chestIndex !== -1) {
        barrelSites.splice(chestIndex, 1);
        props.push({ type: 'chest', ...chestSite, hp: 1 });
      }
    }
    const barrelCount = Math.min(barrelSites.length, randInt(1, 3));
    for (let b = 0; b < barrelCount; b++) {
      const [site] = barrelSites.splice(randInt(0, barrelSites.length - 1), 1);
      props.push({ type: 'barrel', ...site, hp: 1 });
    }

    if (index > 0 && Math.random() < 0.55) pickups.push({ kind: 'vial', bonusId: pick(MAGIC_BONUSES).id, ...pick(sites), bob: rand(0, 6) });
    const coinCount = randInt(1, 3);
    for (let c = 0; c < coinCount; c++) {
      const gem = Math.random() < 0.16;
      pickups.push({ kind: gem ? 'gem' : 'coin', val: gem ? 25 : 5, ...pick(sites), bob: rand(0, 6) });
    }
  });

  if (Math.random() < 0.42 && rooms.length > 2) {
    const room = rooms[randInt(1, rooms.length - 1)];
    const { x, y } = center(room.cx, room.cy);
    cats.push(catAt(x, y, pick(['cat_orange', 'cat_tux']), pick(['Whiskers', 'Sprocket', 'Biscuit', 'Nutmeg', 'Pip'])));
  }

  if (scrollTargetFloor && depth === scrollTargetFloor) {
    let chests = props.filter(pr => pr.type === 'chest');
    if (!chests.length && rooms.length > 1) {
      const room = rooms[randInt(1, rooms.length - 1)];
      const fallbackChest = { type: 'chest', ...center(room.cx, room.y + 1), hp: 1 };
      props.push(fallbackChest);
      chests = [fallbackChest];
    }
    if (chests.length) pick(chests).containsScroll = true;
  }

  const freeLootTiles = [];
  rooms.forEach((room, index) => {
    if (index === 0) return;
    for (let ty = room.y + 1; ty < room.y + room.h - 1; ty++) {
      for (let tx = room.x + 1; tx < room.x + room.w - 1; tx++) {
        if (grid[ty][tx] !== T.FLOOR || (tx === room.cx && ty === room.cy)) continue;
        if (room === end && tx === room.cx && ty === room.cy + 1) continue;
        const pt = center(tx, ty);
        if (!pickups.some(i => i.x === pt.x && i.y === pt.y) && !props.some(p => p.x === pt.x && p.y === pt.y)) {
          freeLootTiles.push(pt);
        }
      }
    }
  });
  const floorLootCount = Math.random() < 0.55 ? 2 : 1;
  for (let l = 0; l < floorLootCount && freeLootTiles.length; l++) {
    const [pt] = freeLootTiles.splice(randInt(0, freeLootTiles.length - 1), 1);
    spawnLootAt(pickups, pt.x, pt.y, depth, player, true);
  }

  if (snailTargetFloor && depth === snailTargetFloor) {
    const edgeCandidates = [];
    rooms.forEach((room, index) => {
      if (index === 0) return;
      for (let ty = room.y + 1; ty < room.y + room.h - 1; ty++) {
        for (let tx = room.x + 1; tx < room.x + room.w - 1; tx++) {
          const onEdge = tx === room.x + 1 || tx === room.x + room.w - 2 || ty === room.y + 1 || ty === room.y + room.h - 2;
          if (!onEdge || grid[ty][tx] !== T.FLOOR || (tx === room.cx && ty === room.cy)) continue;
          if (room === end && tx === room.cx && ty === room.cy + 1) continue;
          const pt = center(tx, ty);
          if (!collidesWorld({ w, h, grid }, pt.x, pt.y, 9) &&
              !pickups.some(i => i.x === pt.x && i.y === pt.y) &&
              !props.some(pr => pr.x === pt.x && pr.y === pt.y)) {
            edgeCandidates.push(pt);
          }
        }
      }
    });
    const snailSpot = edgeCandidates.length ? pick(edgeCandidates) : (freeLootTiles.length ? pick(freeLootTiles) : null);
    if (snailSpot) {
      pickups.push({ kind: 'snail', x: snailSpot.x, y: snailSpot.y, bob: 0 });
    }
  }

  if (isVault) {
    enemies.push(makeEnemy('lich', center(end.cx - 1, end.cy), depth, true));
    enemies.push(makeEnemy('minotaur', center(end.cx + 1, end.cy), depth, true));
  }
  const introducedEnemy = { 2: 'crossbowman', 3: 'spitter', 4: 'wraith', 6: 'cultist', 7: 'dynamiter', 8: 'voidWarlock', 9: 'lich' }[depth];
  if (introducedEnemy) enemies.push(makeEnemy(introducedEnemy, enemyTiles[0], depth, true));
  const targetInitial = Math.min(13, 4 + depth);
  const eligible = enemyTiles.filter(site => !enemies.some(enemy => site.x === enemy.x && site.y === enemy.y));
  const distant = eligible.filter(site => dist(site.x, site.y, stairsUpPos.x, stairsUpPos.y) >= TILE * 4.5);
  const spawnPool = distant.length >= targetInitial - enemies.length ? distant : eligible;
  while (enemies.length < targetInitial && spawnPool.length) {
    const [point] = spawnPool.splice(randInt(0, spawnPool.length - 1), 1);
    enemies.push(makeEnemy(pickEnemyTypeForDepth(depth), point, depth, true));
  }

  if (enemies.length > 0) {
    let bossIdx = 0;
    for (let i = 1; i < enemies.length; i++) {
      if (enemies[i].maxHp > enemies[bossIdx].maxHp) bossIdx = i;
    }
    const chosen = enemies[bossIdx];
    enemies[bossIdx] = makeEnemy(chosen.type, { x: chosen.x, y: chosen.y }, depth, true, false, true);
  }

  const floor = {
    depth, w, h, grid, rooms, poisonPools: [], treasureFountains: [], spawnTiles, torches, pipes, cats, props, pickups, enemies,
    iceTimers: new Float32Array(w * h), iceStyle: new Uint8Array(w * h), hasIce: false,
    spawnUp, spawnDown, stairsUpPos, stairsDownPos, stairsOpen: isVault,
    initialFoes: enemies.length,
    respawnTimer: Math.max(5.5, 11.5 - depth * 0.45)
  };
  if (depth === gravelordTargetFloor && depth >= 2 && depth <= 9) placeGravelordShrine(floor);
  return floor;
}

export function pickEnemyTypeForDepth(depth) {
  const weighted = [];
  for (const [id, def] of Object.entries(ENEMY_TYPES)) {
    if (def.specialOnly || def.minFloor > depth) continue;
    weighted.push(id);
    if (def.minFloor >= depth - 2) weighted.push(id, id);
  }
  return pick(weighted);
}

export function makeEnemy(type, { x, y }, depth, isInitial = false, isMini = false, isFloorBoss = false) {
  const def = ENEMY_TYPES[type];
  if (def.specialOnly) { isInitial = false; isMini = false; isFloorBoss = false; }
  const scale = def.specialOnly ? 1 : 1 + (depth - 1) * 0.09;
  let hp = Math.max(2, Math.round(def.hp * scale * (isMini ? 0.45 : 1)));
  let spd = def.spd * (isMini ? 1.15 : 1) * (def.specialOnly ? 1 : 1 + (depth - 1) * 0.015);
  let dmg = def.dmg;
  let coins = isMini ? 4 : Math.round(def.coins * (1 + depth * 0.1));
  let size = isMini ? 11 : def.size;
  let wardenBuffs = null;
  let name = isMini ? 'Mini Sludge' : def.name;
  if (isInitial && !isMini) {
    const pool = ['hp', 'dmg', 'spd'];
    pool.splice(randInt(0, 2), 1);
    wardenBuffs = pool;
    const mult = isFloorBoss ? 1.5 : 1.2;
    if (wardenBuffs.includes('hp')) hp = Math.round(hp * mult);
    if (wardenBuffs.includes('dmg')) dmg = Math.max(1, Math.round(dmg * mult * 10) / 10);
    if (wardenBuffs.includes('spd')) spd *= mult;
    size = Math.round(size * (isFloorBoss ? 1.28 : 1.16));
    coins = Math.round(coins * (isFloorBoss ? 1.8 : 1.25));
    name = (isFloorBoss ? 'Crowned ' : 'Warden ') + def.name;
  }
  return {
    type, name, sprite: def.sprite, ai: def.ai,
    x, y, vx: 0, vy: 0, hp, maxHp: hp, spd, dmg, coins, size,
    specialOnly: Boolean(def.specialOnly), isGravelord: Boolean(def.isGravelord), knockResist: def.knockResist || 0,
    poisonCd: 2.2, summonCd: 6,
    isMini, isInitial, isFloorBoss: Boolean(isFloorBoss && isInitial && !isMini), wardenBuffs,
    facing: 1, state: 'idle', stateT: rand(0.4, 1.4), atkCd: rand(0.5, 1.3),
    hurtFlash: 0, burnT: 0, burnTick: 0, slowT: 0, freezeT: 0, mudSlowT: 0,
    shieldUp: false, stolenCoins: 0, stolenItem: null,
    mineCd: rand(1.4, 2.4), iceCd: rand(2.2, 3.8), roamAngle: rand(0, Math.PI * 2), roamT: rand(0.8, 2.0),
    telegraphX: 0, telegraphY: 0, animT: rand(0, 10)
  };
}

export function spawnLootAt(pickups, x, y, depth, playerOrHeadgear = null, forceEquipment = false) {
  const player = playerOrHeadgear && typeof playerOrHeadgear === 'object' ? playerOrHeadgear : null;
  const luck = player ? playerLuck(player) : (playerOrHeadgear === 'hat' ? 0.11 : 0);
  const rareChance = 0.13 + luck + depth * 0.018;
  const roll = Math.random();
  if (forceEquipment || roll < 0.56 + luck * 0.12) {
    const position = { x, y, bob: rand(0, 6) };
    if (player && Math.random() < 0.11) {
      const owned = [];
      for (const wid of (player.weapons || [])) {
        if (wid && itemLevel(player, wid) < MAX_ITEM_LEVEL) owned.push({ kind: 'weapon', weaponId: wid });
      }
      if (player.headgear && !HEADGEAR[player.headgear]?.bossOnly && itemLevel(player, player.headgear) < MAX_ITEM_LEVEL) {
        owned.push({ kind: 'gear', gearId: player.headgear });
      }
      if (player.shoes && itemLevel(player, player.shoes) < MAX_ITEM_LEVEL) {
        owned.push({ kind: 'shoes', shoeId: player.shoes });
      }
      if ((player.lampLevel || 1) < MAX_ITEM_LEVEL) owned.push({ kind: 'lamp' });
      if (owned.length) {
        pickups.push({ ...pick(owned), ...position });
        return;
      }
    }
    const equipment = Math.random();
    if (equipment < rareChance) {
      const rarePool = ['laser', 'flame', 'colt', 'katana', 'grass', 'icehammer', 'vampire', 'ghostraffe']
        .filter(id => (WEAPONS[id].minFloor || 1) <= depth);
      pickups.push({ kind: 'weapon', weaponId: pick(rarePool), ...position });
    } else if (equipment < 0.56) {
      const commonPool = Object.keys(WEAPONS)
        .filter(id => !WEAPONS[id].rare && (WEAPONS[id].minFloor || 1) <= depth);
      pickups.push({ kind: 'weapon', weaponId: pick(commonPool), ...position });
    } else if (equipment < 0.73) {
      pickups.push({ kind: 'gear', gearId: pick(Object.keys(HEADGEAR).filter(id => !HEADGEAR[id].bossOnly)), ...position });
    } else if (equipment < 0.90) {
      pickups.push({ kind: 'shoes', shoeId: pick(Object.keys(SHOES)), ...position });
    } else if (!player || (player.lampLevel || 1) < MAX_ITEM_LEVEL) {
      pickups.push({ kind: 'lamp', ...position });
    } else {
      pickups.push({ kind: 'shoes', shoeId: pick(Object.keys(SHOES)), ...position });
    }
  } else if (roll < 0.78) {
    pickups.push({ kind: 'vial', bonusId: pick(MAGIC_BONUSES).id, x, y, bob: rand(0, 6) });
  } else {
    const count = randInt(3, 6);
    for (let i = 0; i < count; i++) {
      const gem = Math.random() < 0.25;
      pickups.push({ kind: gem ? 'gem' : 'coin', val: gem ? 25 : 8, x, y, vx: rand(-55, 55), vy: rand(-55, 55), bob: rand(0, 6) });
    }
  }
}

export function isTileSolid(floor, tx, ty) {
  return !WALKABLE.has(floor.grid[ty]?.[tx]);
}

export function isPointSolid(floor, x, y) {
  return isTileSolid(floor, Math.floor(x / TILE), Math.floor(y / TILE));
}

export function collidesWorld(floor, x, y, radius) {
  const x1 = Math.floor((x - radius) / TILE), x2 = Math.floor((x + radius) / TILE);
  const y1 = Math.floor((y - radius) / TILE), y2 = Math.floor((y + radius) / TILE);
  return isTileSolid(floor, x1, y1) || isTileSolid(floor, x1, y2) ||
         isTileSolid(floor, x2, y1) || isTileSolid(floor, x2, y2);
}

export function nearestWalkablePoint(floor, point, radius = 9) {
  let nearest = floor.spawnUp;
  let best = Infinity;
  for (let y = 0; y < floor.h; y++) {
    for (let x = 0; x < floor.w; x++) {
      if (isTileSolid(floor, x, y)) continue;
      const candidate = center(x, y);
      const distance = dist(point.x, point.y, candidate.x, candidate.y);
      if (distance < best && !collidesWorld(floor, candidate.x, candidate.y, radius)) {
        nearest = candidate;
        best = distance;
      }
    }
  }
  return nearest;
}

export function resolveWallStuck(floor, entity, radius) {
  if (!collidesWorld(floor, entity.x, entity.y, radius)) return false;
  for (let r = 2; r <= 16; r += 2) {
    for (let a = 0; a < 8; a++) {
      const ang = a * Math.PI / 4;
      const nx = entity.x + Math.cos(ang) * r;
      const ny = entity.y + Math.sin(ang) * r;
      if (!collidesWorld(floor, nx, ny, radius)) {
        entity.x = nx;
        entity.y = ny;
        return true;
      }
    }
  }
  const safe = nearestWalkablePoint(floor, entity, radius);
  entity.x = safe.x;
  entity.y = safe.y;
  return true;
}

export function updateFloorClearance(floor) {
  floor.initialFoes = floor.enemies.filter(enemy => enemy.isInitial && enemy.hp > 0).length;
  const opened = floor.depth > 0 && floor.depth < FINAL_DEPTH && !floor.stairsOpen && floor.initialFoes === 0;
  if (opened) floor.stairsOpen = true;
  return opened;
}

export function moveWithCollision(floor, entity, dx, dy, radius) {
  let hitWall = false;
  const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 4));
  for (let i = 0; i < steps; i++) {
    const x = entity.x + dx / steps;
    if (dx && collidesWorld(floor, x, entity.y, radius)) hitWall = true;
    else entity.x = x;
    const y = entity.y + dy / steps;
    if (dy && collidesWorld(floor, entity.x, y, radius)) hitWall = true;
    else entity.y = y;
  }
  return hitWall;
}

export function hasLineOfSight(floor, x1, y1, x2, y2, radius = 0) {
  const steps = Math.max(1, Math.ceil(dist(x1, y1, x2, y2) / 6));
  for (let i = 0; i <= steps; i++) {
    const x = x1 + (x2 - x1) * i / steps;
    const y = y1 + (y2 - y1) * i / steps;
    if (collidesWorld(floor, x, y, radius)) return false;
  }
  return true;
}

// One breadth-first search serves both enemy movement and objective guidance.
export function getNavigation(floor, player) {
  const { w, h } = floor;
  const start = tileIndex(floor, player);
  if (floor.navigation?.start === start) return floor.navigation;

  const prev = new Int16Array(w * h).fill(-1);
  const cost = new Int16Array(w * h).fill(-1);
  const queue = [start];
  cost[start] = 0;
  for (let i = 0; i < queue.length; i++) {
    const index = queue[i];
    const x = index % w, y = Math.floor(index / w);
    for (const [dx, dy] of CARDINAL_STEPS) {
      if (isTileSolid(floor, x + dx, y + dy)) continue;
      const next = index + dx + dy * w;
      if (cost[next] !== -1) continue;
      prev[next] = index;
      cost[next] = cost[index] + 1;
      queue.push(next);
    }
  }
  floor.navigation = { start, prev, cost };
  return floor.navigation;
}

export function tileIndex(floor, point) {
  return Math.floor(point.x / TILE) + Math.floor(point.y / TILE) * floor.w;
}

export function tilePoint(floor, index) {
  return center(index % floor.w, Math.floor(index / floor.w));
}

export function pickFleeHeading(floor, entity, player) {
  const nav = getNavigation(floor, player);
  const curIdx = tileIndex(floor, entity);
  const cx = curIdx % floor.w;
  const cy = Math.floor(curIdx / floor.w);
  const curCost = nav.cost[curIdx];
  let bestIdx = -1;
  let bestScore = -Infinity;
  for (const [dx, dy] of CARDINAL_STEPS) {
    const nx = cx + dx, ny = cy + dy;
    if (isTileSolid(floor, nx, ny)) continue;
    const nIdx = nx + ny * floor.w;
    const cost = nav.cost[nIdx];
    if (cost < 0) continue;
    const pt = tilePoint(floor, nIdx);
    const score = cost * 30 + dist(pt.x, pt.y, player.x, player.y);
    if (cost > curCost && score > bestScore) {
      bestScore = score;
      bestIdx = nIdx;
    }
  }
  if (bestIdx >= 0) {
    const target = tilePoint(floor, bestIdx);
    const current = tilePoint(floor, curIdx);
    if (current.y !== target.y && Math.abs(current.x - entity.x) > 2) target.y = current.y;
    if (current.x !== target.x && Math.abs(current.y - entity.y) > 2) target.x = current.x;
    return Math.atan2(target.y - entity.y, target.x - entity.x);
  }
  return Math.atan2(entity.y - player.y, entity.x - player.x);
}

export function freezeFloorArea(floor, cx, cy, radius, duration, fallback = null) {
  if (!floor?.grid) return;
  if (!floor.iceTimers) {
    floor.iceTimers = new Float32Array(floor.w * floor.h);
    floor.iceStyle = new Uint8Array(floor.w * floor.h);
  }

  if (radius <= 14) {
    let tx = Math.floor(cx / TILE);
    let ty = Math.floor(cy / TILE);
    if (isTileSolid(floor, tx, ty) && fallback) {
      tx = Math.floor(fallback.x / TILE);
      ty = Math.floor(fallback.y / TILE);
    }
    if (tx >= 0 && ty >= 0 && tx < floor.w && ty < floor.h && !isTileSolid(floor, tx, ty)) {
      const idx = ty * floor.w + tx;
      if (duration > floor.iceTimers[idx]) floor.iceTimers[idx] = duration;
      floor.iceStyle[idx] = 2;
      floor.hasIce = true;
    }
    return;
  }

  const minTx = Math.max(0, Math.floor((cx - radius) / TILE));
  const maxTx = Math.min(floor.w - 1, Math.ceil((cx + radius) / TILE));
  const minTy = Math.max(0, Math.floor((cy - radius) / TILE));
  const maxTy = Math.min(floor.h - 1, Math.ceil((cy + radius) / TILE));
  let frozeAny = false;

  for (let ty = minTy; ty <= maxTy; ty++) {
    for (let tx = minTx; tx <= maxTx; tx++) {
      if (isTileSolid(floor, tx, ty)) continue;
      const pt = center(tx, ty);
      const d = dist(cx, cy, pt.x, pt.y);
      // Organic jagged pixel perimeter so frozen patches aren't rigid squares or smooth circles
      const jitter = Math.sin(tx * 12.7 + ty * 31.3) * 6.5;
      if (d > radius + jitter) continue;
      const idx = ty * floor.w + tx;
      const isDeep = d <= radius * 0.68 + jitter * 0.5;
      const tileDur = isDeep ? duration : duration * 0.85;
      if (tileDur > floor.iceTimers[idx]) floor.iceTimers[idx] = tileDur;
      floor.iceStyle[idx] = isDeep ? 2 : Math.max(floor.iceStyle[idx], 1);
      frozeAny = true;
    }
  }
  if (frozeAny) floor.hasIce = true;
}

export function isPointOnIce(floor, x, y) {
  if (!floor?.hasIce || !floor.iceTimers) return false;
  const tx = Math.floor(x / TILE);
  const ty = Math.floor(y / TILE);
  if (tx < 0 || ty < 0 || tx >= floor.w || ty >= floor.h) return false;
  return floor.iceTimers[ty * floor.w + tx] > 0;
}

export function updateFloorIce(floor, dt) {
  if (!floor?.hasIce || !floor.iceTimers) return;
  const timers = floor.iceTimers;
  let any = false;
  for (let i = 0; i < timers.length; i++) {
    if (timers[i] > 0) {
      timers[i] -= dt;
      if (timers[i] > 0) any = true;
      else {
        timers[i] = 0;
        if (floor.iceStyle) floor.iceStyle[i] = 0;
      }
    }
  }
  floor.hasIce = any;
}

export function findVinePath(floor, fromPt, toPt, maxTiles = 10) {
  // Give the sampled sight ray enough clearance to avoid clipping stone corners.
  if (hasLineOfSight(floor, fromPt.x, fromPt.y, toPt.x, toPt.y, 2)) {
    return [{ x: toPt.x, y: toPt.y }];
  }
  const { w, h } = floor;
  const start = tileIndex(floor, fromPt);
  const goal = tileIndex(floor, toPt);
  if (start === goal) return [{ x: toPt.x, y: toPt.y }];

  const prev = new Map([[start, -1]]);
  const depth = new Map([[start, 0]]);
  const queue = [start];
  let found = false;

  for (let i = 0; i < queue.length; i++) {
    const cur = queue[i];
    const d = depth.get(cur);
    if (d >= maxTiles) continue;
    const x = cur % w, y = Math.floor(cur / w);
    for (const [dx, dy] of CARDINAL_STEPS) {
      const nx = x + dx, ny = y + dy;
      if (isTileSolid(floor, nx, ny)) continue;
      const next = nx + ny * w;
      if (prev.has(next)) continue;
      prev.set(next, cur);
      depth.set(next, d + 1);
      if (next === goal) { found = true; break; }
      queue.push(next);
    }
    if (found) break;
  }

  if (!found) return null;
  const path = [];
  let cur = goal;
  while (cur !== start && cur !== -1) {
    path.push(tilePoint(floor, cur));
    cur = prev.get(cur);
  }
  path.reverse();
  if (path.length) path[path.length - 1] = { x: toPt.x, y: toPt.y };
  else path.push({ x: toPt.x, y: toPt.y });
  return path;
}


export function placeGravelordShrine(floor) {
  if (!floor?.rooms?.length || floor.depth < 2 || floor.depth > 9) return null;
  const distanceSq = (a, b) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
  const candidates = [...floor.rooms].sort((a,b) =>
    Number(b.w >= 7 && b.h >= 7) - Number(a.w >= 7 && a.h >= 7) || b.w * b.h - a.w * a.h);
  for (const room of candidates) {
    const points = [];
    for (let ty = room.y + 1; ty < room.y + room.h - 1; ty++) {
      for (let tx = room.x + 1; tx < room.x + room.w - 1; tx++) {
        if (floor.grid[ty][tx] !== T.FLOOR) continue;
        const pt = center(tx,ty);
        if (collidesWorld(floor, pt.x, pt.y, 26)) continue;
        if ([...(floor.props || []), ...(floor.pickups || [])].some(o => distanceSq(pt, o) < 24 ** 2)) continue;
        if ([floor.stairsUpPos, floor.stairsDownPos, floor.spawnUp, floor.spawnDown].filter(Boolean).some(o => distanceSq(pt, o) < 48 ** 2)) continue;
        points.push(pt);
      }
    }
    points.sort((a,b) => distanceSq(a,center(room.cx,room.cy)) - distanceSq(b,center(room.cx,room.cy)));
    if (points.length) {
      floor.gravelordShrine = { ...points[0], state: 'idle', animT: 0, promptShown: false };
      return floor.gravelordShrine;
    }
  }
  // Dense fallback layouts still get a clear central altar, without moving stairs or quest chests.
  for (const room of [...floor.rooms].sort((a,b)=>b.w*b.h-a.w*a.h)) {
    const pt = center(room.cx,room.cy);
    if (floor.grid[room.cy][room.cx] !== T.FLOOR || collidesWorld(floor,pt.x,pt.y,9)) continue;
    if ((floor.props || []).some(o=>distanceSq(pt,o)<24**2)) continue;
    if ((floor.pickups || []).some(o=>distanceSq(pt,o)<24**2)) continue;
    floor.gravelordShrine = { ...pt, state: 'idle', animT: 0, promptShown: false };
    return floor.gravelordShrine;
  }
  return null;
}

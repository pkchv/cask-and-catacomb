import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createCombat } from '../src/combat.js?v=12';
import {
  T, collidesWorld, generateDungeonFloor, getNavigation, makeEnemy,
  tileIndex, updateFloorClearance
} from '../src/world.js?v=12';

test('every generated defender and exit is reachable', () => {
  const random = Math.random;
  try {
    for (let seed = 0; seed < 100; seed++) {
      let state = seed;
      Math.random = () => {
        state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
        return state / 4294967296;
      };
      for (let depth = 1; depth <= 10; depth++) {
        const floor = generateDungeonFloor(depth);
        const navigation = getNavigation(floor, floor.spawnUp);
        const positions = [
          floor.spawnUp, floor.spawnDown, floor.stairsUpPos, floor.stairsDownPos,
          ...floor.enemies, ...floor.pickups
        ].filter(Boolean);

        assert.equal(floor.enemies.length, Math.min(13, 4 + depth));
        for (const position of positions) {
          const context = 'seed ' + seed + ', depth ' + depth;
          assert.equal(collidesWorld(floor, position.x, position.y, 9), false, context);
          assert(navigation.cost[tileIndex(floor, position)] >= 0, context);
        }
      }
    }
  } finally {
    Math.random = random;
  }
});

test('a bat routes around walls and the last defender unlocks floor -9', () => {
  const w = 15, h = 13;
  const grid = Array.from({ length: h }, (_, y) =>
    Array.from({ length: w }, (_, x) =>
      x > 0 && y > 0 && x < w - 1 && y < h - 1 ? T.FLOOR : T.WALL
    )
  );
  for (let y = 1; y < h - 2; y++) grid[y][7] = T.WALL;
  const spawn = { x: 9.5 * 24, y: 5.5 * 24 };
  const bat = makeEnemy('bat', { x: 5.5 * 24, y: 5.5 * 24 }, 9, true);
  const floor = {
    w, h, grid, depth: 9, spawnUp: spawn, enemies: [bat],
    pickups: [], props: [], initialFoes: 999, stairsOpen: false
  };
  const game = {
    mode: 'play', curFloor: floor, player: { ...spawn, invuln: 1000 },
    coins: 0, kills: 0, shake: 0, hitStop: 0, projectiles: [], puddles: [], hexes: []
  };
  const combat = createCombat(game, {
    particles() {}, floatText() {}, toast() {}, refreshHud() {}, gameOver() {}
  });

  for (let frame = 0; frame < 1100; frame++) {
    combat.updateEnemies(1 / 60);
    assert.equal(collidesWorld(floor, bat.x, bat.y, bat.size * 0.38), false);
  }
  assert(Math.hypot(bat.x - spawn.x, bat.y - spawn.y) < 30);
  assert.equal(floor.initialFoes, 1);

  // Recover an enemy left inside a wall by earlier movement.
  bat.x = 7.5 * 24;
  bat.y = 3.5 * 24;
  combat.updateEnemies(1 / 60);
  assert.equal(collidesWorld(floor, bat.x, bat.y, bat.size * 0.38), false);

  combat.damageEnemy(bat, 999);
  combat.damageEnemy(bat, 999);
  assert.equal(game.kills, 1);
  assert.equal(floor.initialFoes, 0);
  assert.equal(floor.stairsOpen, true);

  floor.enemies.push(makeEnemy('skeleton', spawn, 9, false));
  updateFloorClearance(floor);
  assert.equal(floor.stairsOpen, true);
  assert.equal(floor.initialFoes, 0);
});

function meleeFixture(weapon, enemyType = 'zombie') {
  const w = 20, h = 20;
  const grid = Array.from({ length: h }, (_, y) =>
    Array.from({ length: w }, (_, x) =>
      x > 0 && y > 0 && x < w - 1 && y < h - 1 ? T.FLOOR : T.WALL
    )
  );
  const player = {
    x: 240, y: 240, vx: 0, vy: 0, fx: 1, fy: 0,
    hp: 8, maxHp: 12, invuln: 1000, dashTime: 0,
    weapons: [weapon, null], activeSlot: 0, atkCd: 0, stun: 0,
    heat: 0, instability: 0, reloadTimer: 0, coltAmmo: 6
  };
  const enemy = makeEnemy(enemyType, { x: player.x + 22, y: player.y }, 1);
  enemy.hp = enemy.maxHp = 200;
  const floor = {
    w, h, grid, depth: 1, spawnUp: { x: player.x, y: player.y },
    enemies: [enemy], props: [], pickups: [], initialFoes: 0, stairsOpen: true
  };
  const game = {
    mode: 'play', player, curFloor: floor, coins: 0, kills: 0, shake: 0, hitStop: 0,
    projectiles: [], slashes: [], beams: [], puddles: [], hexes: [], iceZones: []
  };
  const combat = createCombat(game, {
    particles() {}, floatText() {}, toast() {}, refreshHud() {}, gameOver() {}
  });
  return { player, enemy, game, combat };
}

test('ice hammer breaks shields, extinguishes burn, and freezes enemies solid', () => {
  const { player, enemy, game, combat } = meleeFixture('icehammer', 'knight');
  const nearby = makeEnemy('cultist', { x: player.x - 40, y: player.y }, 6);
  nearby.atkCd = 0;
  game.curFloor.enemies.push(nearby);
  enemy.shieldUp = true;
  enemy.burnT = 60;
  combat.attack();

  assert.equal(enemy.shieldUp, false);
  assert(enemy.hp < enemy.maxHp);
  assert.equal(enemy.freezeT, 7);
  assert.equal(nearby.freezeT, 7);
  assert.equal(enemy.burnT, 0);
  assert.equal(game.iceZones.length, 1);
  assert.equal(game.iceZones[0].life, 16);
  assert.equal(game.iceZones[0].r, 50);

  const frozen = [enemy, nearby].map(e => [e.x, e.y, e.animT]);
  for (let frame = 0; frame < 419; frame++) combat.updateEnemies(1 / 60);
  assert.deepEqual([enemy, nearby].map(e => [e.x, e.y, e.animT]), frozen);
  assert.equal(game.hexes.length, 0);
  assert.equal(game.projectiles.length, 0);
  combat.updateEnemies(0.1);
  assert.equal(enemy.freezeT, 0);
  assert(enemy.animT > frozen[0][2]);
});

test('mud slow reduces movement to 55% and repeated hits do not stack or refresh it', () => {
  const { player, enemy, game, combat } = meleeFixture('mudmud');
  combat.attack();
  assert.equal(enemy.mudSlowT, 8);

  enemy.x = player.x + 80;
  const before = enemy.x;
  combat.updateEnemies(1);
  assert.equal(enemy.mudSlowT, 7);
  assert(Math.abs(before - enemy.x - enemy.spd * 0.55) < 0.001);

  player.atkCd = 0;
  game.hitStop = 0;
  enemy.x = player.x + 22;
  combat.attack();
  assert.equal(enemy.mudSlowT, 7);
});

test('vampire blade heals only when damage lands and caps healing at maximum HP', () => {
  const { player, enemy, game, combat } = meleeFixture('vampire', 'knight');
  enemy.shieldUp = true;
  assert.equal(combat.damageEnemy(enemy, 5), false);
  combat.attack();
  assert.equal(player.hp, 8);

  enemy.shieldUp = false;
  player.atkCd = 0;
  game.hitStop = 0;
  combat.attack();
  assert.equal(player.hp, 9);

  player.hp = 11.5;
  player.atkCd = 0;
  game.hitStop = 0;
  enemy.x = player.x + 22;
  combat.attack();
  assert.equal(player.hp, 12);
  enemy.hp = 0;
  assert.equal(combat.damageEnemy(enemy, 5), false);
});

test('flame burns last 60 seconds with rapid ticks, and frost extinguishes them', () => {
  const { player, enemy, game, combat } = meleeFixture('flame');
  combat.attack();
  assert.equal(enemy.burnT, 60);
  const before = enemy.hp;
  combat.updateEnemies(1 / 60);
  assert(enemy.hp < before);
  assert.equal(enemy.burnTick, 0.36);

  player.weapons[0] = 'frost';
  player.atkCd = 0;
  game.hitStop = 0;
  enemy.x = player.x + 22;
  combat.attack();
  for (let frame = 0; frame < 5; frame++) combat.updateProjectiles(1 / 60);
  assert.equal(enemy.burnT, 0);
  assert(enemy.slowT > 0);
});

test('burn damage skips hit flash and hit stop', () => {
  const { enemy, game, combat } = meleeFixture('sword');
  enemy.hurtFlash = 0;
  game.hitStop = 0;
  const before = enemy.hp;
  combat.damageEnemy(enemy, 1.2, 0, 0, false, 0, true);
  assert.equal(enemy.hp, before - 1.2);
  assert.equal(enemy.hurtFlash, 0);
  assert.equal(game.hitStop, 0);
});

test('ice hammer retains at most five seeded ice zones', () => {
  const { player, game, combat } = meleeFixture('icehammer');
  game.curFloor.enemies.length = 0;
  for (let swing = 0; swing < 12; swing++) {
    player.atkCd = 0;
    game.hitStop = 0;
    combat.attack();
  }
  assert.equal(game.iceZones.length, 5);
  assert(game.iceZones.every(zone => Number.isFinite(zone.seed)));
});

test('Jordans double dash duration and extend invulnerability', () => {
  const { player, combat } = meleeFixture('sword');
  player.invuln = 0;
  combat.dash({ x: 1, y: 0 });
  assert.equal(player.dashTime, 0.17);
  player.dashCd = 0;
  player.shoes = 'jordans';
  combat.dash({ x: 1, y: 0 });
  assert.equal(player.dashTime, 0.17 * 1.75);
  assert.equal(player.invuln, 0.24 * 1.75);
  player.dashCd=0;player.itemLevels={jordans:2};combat.dash({x:1,y:0});
  assert.equal(player.dashTime,0.34);assert.equal(player.invuln,0.48);
});

test('Hazmat shoes block acid and venom while unprotected acid starts poison', () => {
  const { player, game, combat } = meleeFixture('sword');
  function fire(kind) {
    game.projectiles.push({
      from: 'enemy', kind, ownerName: 'Toxic Sludge', x: player.x, y: player.y,
      vx: 0, vy: 0, dmg: 1, life: 1, color: '#6eff54'
    });
    combat.updateProjectiles(1 / 60);
  }
  player.invuln = 0;
  player.poisonTimer = 0;
  player.shoes = 'hazmat';
  fire('acid');
  fire('venom');
  assert.equal(player.hp, 8);
  assert.equal(player.poisonTimer, 0);
  player.shoes = null;
  fire('acid');
  assert.equal(player.hp, 7);
  assert.equal(player.poisonTimer, 4);
});

test('large and mini sludge both leave capped puddles and spit acid', () => {
  for (const mini of [false, true]) {
    const { enemy, game, combat } = meleeFixture('sword', 'sludge');
    enemy.isMini = mini;
    enemy.stateT = 0;
    enemy.atkCd = 0;
    game.puddles = Array.from({ length: 18 }, () => ({ x: 50, y: 50, r: 10, life: 1 }));
    combat.updateEnemies(1 / 60);
    assert.equal(game.puddles.length, 18);
    assert.equal(game.puddles.at(-1).r, mini ? 7.5 : 11);
    assert(game.projectiles.some(shot => shot.kind === 'acid'));
  }
});

test('melee snaps to enemy shots and cuts multiple shots without removing friendly fire', () => {
  const { player, game, combat } = meleeFixture('sword');
  game.curFloor.enemies = [];
  const shot = (from, x, y) => ({ from, x, y, color: '#a83dff' });
  const friendly = shot('player', player.x, player.y + 20);
  const distant = shot('enemy', player.x, player.y + 70);
  const rear = shot('enemy', player.x, player.y - 30);
  game.projectiles = [friendly, distant, rear,
    shot('enemy', player.x, player.y + 20), shot('enemy', player.x + 5, player.y + 25)];
  combat.attack();
  assert(player.fy > 0.99);
  assert.deepEqual(game.projectiles, [friendly, distant, rear]);
  assert.equal(game.hitStop, 0.02);
});

test('melee cuts respect walls and prioritize nearby enemies', () => {
  const { player, enemy, game, combat } = meleeFixture('sword');
  const rear = { from: 'enemy', x: player.x - 30, y: player.y, color: '#fff' };
  game.projectiles = [rear];
  combat.attack();
  assert(enemy.hp < enemy.maxHp);
  assert.deepEqual(game.projectiles, [rear]);
  game.curFloor.enemies = [];
  game.curFloor.grid[10][11] = T.WALL;
  const blocked = { from: 'enemy', x: 275, y: 240, color: '#fff' };
  game.projectiles = [blocked];
  player.atkCd = game.hitStop = 0;
  combat.attack();
  assert.deepEqual(game.projectiles, [blocked]);
});

test('Void Warlock fires slow six-second homing orbs with a larger hit radius', () => {
  const { player, enemy, game, combat } = meleeFixture('sword', 'voidWarlock');
  enemy.x = player.x + 120;
  enemy.atkCd = 0;
  combat.updateEnemies(1 / 60);
  const orb = game.projectiles[0];
  assert.equal(orb.kind, 'voidOrb');
  assert.equal(orb.life, 6);
  assert.equal(orb.hp, 3);
  assert.equal(orb.maxHp, 3);
  assert.equal(orb.dmg, 4);
  assert(Math.abs(Math.hypot(orb.vx, orb.vy) - 68) < 1e-8);
  orb.vx = 0; orb.vy = 68;
  combat.updateProjectiles(0.1);
  assert(orb.vx < 0);
  assert(Math.abs(Math.atan2(orb.vy, orb.vx) - Math.PI / 2 - 0.155) < 1e-8);
  orb.x = player.x + 10; orb.y = player.y; orb.vx = orb.vy = 0;
  player.invuln = 0;
  combat.updateProjectiles(0.01);
  assert.equal(player.hp, 4);
  assert.equal(game.projectiles.length, 0);
});

test('Lich summons frail Dread Skeletons while normal floors exclude them', () => {
  const { enemy, game, combat } = meleeFixture('sword', 'lich');
  enemy.atkCd = 0;
  const random = Math.random;
  try {
    Math.random = () => 0.25;
    combat.updateEnemies(1 / 60);
    const summons = game.curFloor.enemies.filter(e => e.type === 'dreadSkeleton');
    assert.equal(summons.length, 2);
    assert(summons.every(e => e.hp === 2 && e.spd === 122 && !e.isInitial));
    for (let depth = 1; depth <= 10; depth++) {
      const floor = generateDungeonFloor(depth);
      assert(!floor.enemies.some(e => e.type === 'dreadSkeleton'));
      if (depth === 8) assert(floor.enemies.some(e => e.type === 'voidWarlock'));
      if (depth === 9) assert(floor.enemies.some(e => e.type === 'lich'));
    }
  } finally { Math.random = random; }
});

test('Cinder Acolyte warns over 38 pixels and detonates a larger visible blast', () => {
  const { player, enemy, game, combat } = meleeFixture('sword', 'cultist');
  game.explosions = [];
  enemy.atkCd = 0;
  combat.updateEnemies(1 / 60);
  assert.equal(game.hexes[0].r, 38);
  combat.updateHexes(0.9);
  assert.equal(game.explosions.length, 0);
  player.invuln = 0;
  combat.updateHexes(0.06);
  assert.equal(game.hexes.length, 0);
  assert.equal(game.explosions[0].r, 57);
  assert.equal(game.explosions[0].life, 0.45);
  assert.equal(game.shake, 7);
  assert.equal(player.hp, 5);
});

test('Ghostraffe chomps enemies, projectiles and props through walls with bounded reach', () => {
  const { player, enemy, game, combat } = meleeFixture('ghostraffe');
  game.curFloor.grid[10][11] = T.WALL;
  enemy.x = player.x + 100;
  const offLine = makeEnemy('zombie', { x: enemy.x, y: enemy.y + 65 }, 1);
  game.curFloor.enemies.push(offLine);
  const target = { type: 'barrel', x: player.x + 90, y: player.y, hp: 1 };
  game.curFloor.props.push(target);
  const near = { from: 'enemy', x: player.x + 90, y: player.y, color: '#fff' };
  const far = { from: 'enemy', x: player.x + 170, y: player.y, color: '#fff' };
  game.projectiles = [near, far];
  combat.attack();
  assert(enemy.hp < enemy.maxHp);
  assert.equal(offLine.hp, offLine.maxHp);
  assert.equal(target.hp, 0);
  assert.deepEqual(game.projectiles, [far]);
  assert.equal(game.slashes[0].weaponId, 'ghostraffe');
  assert.equal(game.slashes[0].life, 0.22);
});

test('upgraded mud, frost, repeater and Colt apply their combat perks', () => {
  const { player, enemy, game, combat } = meleeFixture('mudmud');
  player.itemLevels = { mudmud: 5, frost: 6, crossbow: 5, colt: 5 };
  combat.attack();
  assert.equal(enemy.mudSlowT, 14);
  assert.equal(enemy.mudSlowFactor, 0.35);
  enemy.x = player.x + 90;
  const before = enemy.x;
  combat.updateEnemies(1);
  assert(Math.abs(before - enemy.x - enemy.spd * 0.35) < 1e-8);
  for (const [weapon, count, pierce] of [['frost', 2, 3], ['crossbow', 4, 2], ['colt', 1, 2]]) {
    player.weapons[0] = weapon;
    player.atkCd = game.hitStop = 0;
    game.projectiles = [];
    combat.attack();
    const main = game.projectiles.filter(s => s.kind !== 'spark');
    assert.equal(main.length, count);
    assert(main.every(s => s.pierce === pierce));
  }
});

test('upgraded armor, shoes and immunity alter damage, dashes and venom', () => {
  const { player, game, combat } = meleeFixture('vampire');
  player.itemLevels = { helmet: 6, nokia3310: 5, hood: 6, jordans: 6, vampire: 5 };
  player.headgear = 'helmet'; player.shoes = 'nokia3310'; player.invuln = 0;
  combat.damagePlayer(10, 'test');
  assert.equal(player.hp, 1);
  assert.equal(player.invuln, 0.97);
  player.headgear = 'hood'; player.shoes = 'jordans'; player.dashCd = 0;
  combat.dash({x:1,y:0});
  assert(Math.abs(player.dashVx - 290 * 1.2 * 1.25) < 1e-8);
  assert(Math.abs(player.dashCd - 1.05 * 0.55 * 0.82 * 0.85) < 1e-8);
  player.itemLevels.helmet = 5; player.headgear = 'helmet';
  player.shoes = null; player.invuln = player.dashTime = 0; player.hp = 12;
  game.projectiles = [{from:'enemy',kind:'venom',x:player.x,y:player.y,vx:0,vy:0,life:1,dmg:1}];
  combat.updateProjectiles(1/60);
  assert(!player.slowTimer);
});

test('organic floor loot has one or two unobstructed drops and no fixed item introductions', () => {
  const found = new Set();
  for (let seed=1;seed<=35;seed++) {
    const floor = generateDungeonFloor(2);
    const equipment = floor.pickups.filter(p=>['weapon','gear','shoes','lamp'].includes(p.kind));
    assert(equipment.length >= 1 && equipment.length <= 2);
    for (const item of equipment) {
      assert(!floor.props.some(p=>p.x===item.x && p.y===item.y));
      assert(!floor.pickups.some(p=>p!==item && p.x===item.x && p.y===item.y));
      found.add(item.weaponId || item.gearId || item.shoeId || item.kind);
    }
  }
  assert(found.size > 3);
});

test('item upgrades persist through swapping, cap at Lv.6 and salvage duplicates', async () => {
  const {gameFixture} = await import('./game-fixture.mjs');
  const {game,createPlayer,usePickup,updatePlayer,updatePickups,applyMagicBonus,renderer,input,elements,refreshHud} = await gameFixture();
  const content = await import('../src/content.js?v=12');
  game.mode = 'play'; game.player = createPlayer();
  const p = game.player;
  function pickup(kind, id) {
    const item = {kind,x:p.x,y:p.y};
    if (kind==='weapon')item.weaponId=id;
    if (kind==='gear')item.gearId=id;
    if (kind==='shoes')item.shoeId=id;
    game.curFloor.pickups.push(item);usePickup(item);
  }
  for (const [kind,defs] of [['weapon',content.WEAPONS],['gear',content.HEADGEAR],['shoes',content.SHOES]]) {
    for (const id of Object.keys(defs)) {
      if(kind==='weapon')p.weapons=[id,null];
      if(kind==='gear')p.headgear=id;
      if(kind==='shoes')p.shoes=id;
      for(let level=2;level<=6;level++) {
        pickup(kind,id);
        assert.equal(p.itemLevels[id],level,id);
        assert.equal(elements.get('toastDesc').textContent,defs[id].upgrades[level-2]);
      }
      const before=game.coins;pickup(kind,id);
      assert.equal(p.itemLevels[id],6);
      assert.equal(game.coins,before+(id==='crown'?150:35));
    }
  }
  p.headgear='helmet';p.shoes='nokia3310';pickup('gear','helmet');
  // Re-equipping gear recomputes the combined level-six HP bonuses.
  pickup('gear','hood');pickup('gear','helmet');
  assert.equal(p.maxHp,19);
  pickup('shoes','hazmat');assert.equal(p.maxHp,18);
  pickup('gear','hood');assert.equal(p.maxHp,14);
  p.weapons=['sword','bow'];p.activeSlot=0;p.coltAmmo=1;pickup('weapon','colt');
  assert.equal(p.coltAmmo,8);
  pickup('weapon','ghostraffe');pickup('weapon','colt');
  assert.equal(content.activeWeapon(p).level,6);
  assert.equal(p.coltAmmo,8);
  p.reloadTimer=0.01;p.coltAmmo=0;updatePlayer(0.02);assert.equal(p.coltAmmo,8);
  p.headgear='hat';applyMagicBonus();assert.equal(p.buff.timer,p.buff.dur);
  assert.equal(p.buff.dur,content.MAGIC_BONUSES.find(b=>b.id===p.buff.id).dur*1.35);
  p.shoes='nokia3310';p.x=200;p.y=170;game.curFloor.pickups=[{kind:'coin',val:100,x:p.x,y:p.y}];
  const coins=game.coins;updatePickups(1/60);assert.equal(game.coins,coins+130);
  p.headgear=null;p.shoes='rollers';p.buff=null;p.weapons=['katana'];p.activeSlot=0;
  p.x=200;p.y=170;p.vx=p.vy=0;game.iceZones=[{x:200,y:170,r:56,life:20,maxLife:20}];
  input.movement=()=>({x:1,y:0});
  updatePlayer(1/60);
  assert(Math.abs(p.vx-108*2.2*1.14*8.5/60)<1e-8);
  game.slashes=[{weaponId:'ghostraffe',x:200,y:170,angle:0,range:150,life:0.11,maxLife:0.22}];
  p.weapons=['ghostraffe'];renderer.draw(game);
  assert(elements.get('weaponNameHud').textContent.includes('LEGENDARY'));
  assert.equal(elements.get('weaponNameHud').style.color,'#ffd84d');
  p.itemLevels.ghostraffe=1;p.headgear=null;p.shoes=null;p.lampLevel=1;refreshHud();
  assert.equal(elements.get('weaponNameHud').style.color,'');
  assert.equal(elements.get('headPill').style.color,'');
  // Rollers retain their full tangent velocity when their other axis hits a wall.
  const floor=game.curFloor;
  for(let y=1;y<floor.h-1;y++)floor.grid[y][7]=T.WALL;
  p.shoes='rollers';p.x=161;p.y=150;p.vx=p.vy=100;
  game.iceZones=[];
  input.movement=()=>({x:Math.SQRT1_2,y:Math.SQRT1_2});
  const expectedVy=100+(108*2.2*Math.SQRT1_2-100)*8.5/60;
  updatePlayer(1/60);
  assert.equal(p.vx,0);
  assert(Math.abs(p.vy-expectedVy)<1e-8);
  // Recover a previously embedded player and cancel the dash that caused it.
  p.x=7.5*24;p.y=150;p.vx=200;p.vy=100;p.dashTime=0.1;
  input.movement=()=>({x:0,y:0});
  updatePlayer(1/60);
  assert.equal(collidesWorld(floor,p.x,p.y,6.2),false);
  assert.equal(p.vx,0);assert.equal(p.vy,0);assert.equal(p.dashTime,0);

});

test('wall recovery handles shallow clipping, deep embedding, and safe positions', async () => {
  const {resolveWallStuck} = await import('../src/world.js?v=12');
  const {game} = meleeFixture('sword');
  const f = game.curFloor;
  for(let y=1;y<f.h-1;y++) f.grid[y][7]=T.WALL;
  const safe = {x:140,y:150};
  assert.equal(resolveWallStuck(f,safe,6.2),false);
  assert.deepEqual(safe,{x:140,y:150});
  const shallow = {x:165,y:150};
  assert.equal(resolveWallStuck(f,shallow,6.2),true);
  assert.equal(collidesWorld(f,shallow.x,shallow.y,6.2),false);
  assert(Math.hypot(shallow.x-165,shallow.y-150)<=16);
  for(let y=3;y<=8;y++)for(let x=3;x<=9;x++)f.grid[y][x]=T.WALL;
  const deep = {x:156,y:132};
  assert.equal(resolveWallStuck(f,deep,6.2),true);
  assert.equal(collidesWorld(f,deep.x,deep.y,6.2),false);
});

test('fast diagonal movement and icy enemies retain movement on the open axis', async () => {
  const {moveWithCollision} = await import('../src/world.js?v=12');
  const {player,enemy,game,combat} = meleeFixture('sword');
  const f=game.curFloor;
  for(let y=1;y<f.h-1;y++)f.grid[y][7]=T.WALL;
  const mover={x:150,y:100};
  assert.equal(moveWithCollision(f,mover,180,180,6.2),true);
  assert.equal(collidesWorld(f,mover.x,mover.y,6.2),false);
  assert(Math.abs(mover.y-280)<1e-8);
  enemy.x=161;enemy.y=140;enemy.vx=100;enemy.vy=100;
  player.x=160;player.y=230;
  game.iceZones=[{x:160,y:150,r:56}];
  const before=enemy.y;
  combat.updateEnemies(1/60);
  assert.equal(enemy.vx,0);
  assert(enemy.vy>90);
  assert(enemy.y-before>1.5);
  assert.equal(collidesWorld(f,enemy.x,enemy.y,enemy.size*0.38),false);
});

test('tier labels and colors clamp correctly, and Ghostraffe keeps its nerfed base stats', async () => {
  const {tierName,tierColor,getWeaponStats}=await import('../src/content.js?v=12');
  assert.equal(tierName('SWORD',-4),'SWORD');
  assert.equal(tierColor(1),'');
  assert.equal(tierName('SWORD',2),'TEMPERED SWORD');
  assert.equal(tierColor(2),'#9cd8ff');
  assert.equal(tierName('SWORD',3),'MYSTIC SWORD');
  assert.equal(tierColor(3),'#7aefff');
  assert.equal(tierName('SWORD',10),'LEGENDARY SWORD');
  assert.equal(tierColor(10),'#ffd84d');
  const w=getWeaponStats({},'ghostraffe');
  assert.equal(w.dmg,3.5);assert.equal(w.cooldown,0.52);assert.equal(w.phasing,true);
});

test('reduced resonance and luck thresholds do not force excess equipment drops', async () => {
  const {spawnLootAt}=await import('../src/world.js?v=12');
  const random=Math.random;
  const player={weapons:['sword'],headgear:'hat',itemLevels:{hat:2},lampLevel:4};
  function loot(sequence){
    Math.random=()=>{assert(sequence.length);return sequence.shift();};
    const drops=[];spawnLootAt(drops,100,100,2,player,true);return drops[0];
  }
  try {
    assert.equal(loot([0.1,0.3,0.1,0]).weaponId,'sword');
    assert.equal(loot([0.1,0.3,0.15,0.8,0.5]).kind,'shoes');
    const drops=[];Math.random=()=>0.59;
    spawnLootAt(drops,100,100,2,player);
    assert.equal(drops[0].kind,'vial');
    const {enemy,game,combat}=meleeFixture('sword');
    Object.assign(game.player,player);Math.random=()=>0.36;
    combat.damageEnemy(enemy,999);
    assert(game.curFloor.pickups.every(p=>p.kind==='coin'||p.kind==='gem'));
  } finally {Math.random=random;}
});

test('Void Warlock orbs take exactly three separate swings while normal shots break immediately', () => {
  const {player,enemy,game,combat}=meleeFixture('sword','voidWarlock');
  enemy.x=player.x+120;enemy.atkCd=0;
  combat.updateEnemies(1/60);
  const orb=game.projectiles[0];
  assert.equal(orb.hp,3);assert.equal(orb.maxHp,3);
  game.curFloor.enemies=[];
  orb.x=player.x+20;orb.y=player.y;orb.vx=orb.vy=0;
  for(let hit=1;hit<=3;hit++) {
    player.atkCd=game.hitStop=0;
    combat.attack();
    assert.equal(orb.hp,3-hit);
    if(hit<3) {
      assert(game.projectiles.includes(orb));assert.equal(orb.hitFlash,0.14);
      assert.equal(game.shake,2.5);
      combat.updateProjectiles(0.05);assert(Math.abs(orb.hitFlash-0.09)<1e-8);
      player.x+=14;
    } else assert(!game.projectiles.includes(orb));
  }
  game.projectiles=[{from:'enemy',x:player.x+20,y:player.y,color:'#fff',hp:1}];
  player.atkCd=game.hitStop=0;combat.attack();assert.equal(game.projectiles.length,0);
});

test('Tavern merchant rolls every offer class at its prescribed blood cost', async () => {
  const {createTavernFloor}=await import('../src/world.js?v=12');
  const random=Math.random;
  const groups=[[0.1,4,4],[0.6,7,5],[0.85,3,8],[0.95,6,6]];
  const ids=new Set();
  try {
    for(const [roll,count,cost] of groups)for(let i=0;i<count;i++) {
      const sequence=[0.1,0.1,0.2,roll,(i+0.5)/count];
      Math.random=()=>{assert(sequence.length);return sequence.shift();};
      const floor=createTavernFloor();
      assert.equal(floor.merchant.sold,false);
      assert.equal(floor.merchant.offer.cost,cost);
      assert.equal(collidesWorld(floor,floor.merchant.x,floor.merchant.y,6.2),false);
      ids.add(floor.merchant.offer.id);
    }
  } finally {Math.random=random;}
  assert.equal(ids.size,20);
});

test('merchant refuses lethal pacts, sells once, upgrades duplicates and persists on return', async () => {
  const {gameFixture}=await import('./game-fixture.mjs');
  const {game,createPlayer,interact,findInteraction,enterFloor,startNewRun,renderer,elements}=await gameFixture();
  game.mode='play';game.player=createPlayer();
  const p=game.player,m=game.curFloor.merchant;
  m.offer={kind:'weapon',id:'sword',name:'IRON SWORD',cost:4};
  p.x=m.x;p.y=m.y+20;p.hp=4;
  assert.equal(findInteraction().type,'merchant');
  assert(findInteraction().label.includes('Pay 4 HP'));
  interact();assert.equal(p.hp,4);assert.equal(m.sold,false);
  assert.equal(elements.get('toastTitle').textContent,'NOT ENOUGH BLOOD');
  p.hp=5;p.maxHp=16;p.headgear='helmet';p.invuln=1000;
  interact();assert.equal(m.sold,true);assert.equal(p.hp,1);assert.equal(p.itemLevels.sword,2);
  // The trade subtracts HP directly; armor and invulnerability cannot discount it.
  assert(game.floatingTexts.some(t=>t.text==='-4 HP'));
  const after=p.hp;interact();assert.equal(p.hp,after);assert.equal(p.itemLevels.sword,2);
  assert.equal(elements.get('toastTitle').textContent,'VAMPIRE MERCHANT');
  enterFloor(1,false);enterFloor(0,true);
  assert.equal(game.curFloor.merchant,m);assert.equal(m.sold,true);
  renderer.draw(game);
  game.mode='gameover';startNewRun();assert.notEqual(game.curFloor.merchant,m);assert.equal(game.curFloor.merchant.sold,false);
});

test('merchant delivers every reward kind and applies elixirs without leaving vial pickups', async () => {
  const {gameFixture}=await import('./game-fixture.mjs');
  const {game,createPlayer,interact,renderer}=await gameFixture();
  const {makeEnemy}=await import('../src/world.js?v=12');
  const offers=[['weapon','ghostraffe'],['gear','hood'],['shoes','hazmat'],['lamp','lamp'],['elixir','elixir']];
  for(const [kind,id] of offers) {
    game.mode='play';game.player=createPlayer();
    const p=game.player,m=game.curFloor.merchant;
    p.x=m.x;p.y=m.y+20;p.hp=12;
    m.sold=false;m.offer={kind,id,name:id,cost:4};
    interact();assert.equal(m.sold,true);assert.equal(p.hp,8);
    if(kind==='weapon')assert(p.weapons.includes(id));
    if(kind==='gear')assert.equal(p.headgear,id);
    if(kind==='shoes')assert.equal(p.shoes,id);
    if(kind==='lamp')assert.equal(p.lampLevel,2);
    if(kind==='elixir')assert(p.buff?.timer>0);
    assert.equal(game.curFloor.pickups.length,0);
  }
  game.curFloor.enemies=[makeEnemy('lich',{x:200,y:160},9)];
  game.projectiles=[{kind:'voidOrb',hp:3,hitFlash:0.14,x:200,y:180,vx:68,vy:0}];
  for(const hp of [3,2,1]){game.projectiles[0].hp=hp;renderer.draw(game);}
});

test('Wardens receive exactly two buffs while summons and mini-sludges remain ordinary', async () => {
  const {ENEMY_TYPES}=await import('../src/content.js?v=12');
  const random=Math.random;
  try {
    for(const roll of [0.1,0.5,0.9]) {
      Math.random=()=>roll;
      for(const type of Object.keys(ENEMY_TYPES)) {
        const normal=makeEnemy(type,{x:100,y:100},6);
        const boss=makeEnemy(type,{x:100,y:100},6,true);
        assert.equal(new Set(boss.wardenBuffs).size,2);
        assert.equal(boss.hp, boss.wardenBuffs.includes('hp')?Math.round(normal.hp*1.2):normal.hp);
        assert.equal(boss.dmg,boss.wardenBuffs.includes('dmg')?Math.max(1,Math.round(normal.dmg*1.2*10)/10):normal.dmg);
        assert.equal(boss.spd,boss.wardenBuffs.includes('spd')?normal.spd*1.2:normal.spd);
        assert.equal(boss.size,Math.round(normal.size*1.16));
        assert.equal(boss.coins,Math.round(normal.coins*1.25));
        assert(boss.name.startsWith('Warden '));assert.equal(normal.wardenBuffs,null);
      }
      assert.equal(makeEnemy('sludge',{x:100,y:100},6,true,true).wardenBuffs,null);
    }
  } finally {Math.random=random;}
  for(let depth=1;depth<=5;depth++)assert(!generateDungeonFloor(depth).enemies.some(e=>e.type==='dynamiter'));
});

test('Legendary alone repeats held attacks and toggles the flaming skull button', async () => {
  const {gameFixture}=await import('./game-fixture.mjs');
  const {game,createPlayer,input,combat,updatePlayer,refreshHud,elements}=await gameFixture();
  game.mode='play';game.player=createPlayer();const p=game.player;
  input.attacking=()=>true;
  for(let level=1;level<=6;level++) {
    p.itemLevels.sword=level;p.atkCd=0;game.hitStop=0;game.slashes=[];
    refreshHud();updatePlayer(1/60);
    assert.equal(game.slashes.length,level===6?1:0);
    assert.equal(elements.get('btnAttack').classList.contains('max-overdrive'),level===6);
    if(level<6)combat.attack();
    assert.equal(game.slashes.length,1);
  }
  assert(elements.get('btnAttack').innerHTML.includes('skull-flame-svg'));
  p.itemLevels.sword=5;refreshHud();assert.equal(elements.get('btnAttack').textContent,'STRIKE');
  assert(!elements.get('weaponNameHud').parentElement.classList.contains('max-overdrive'));
});

test('thieves steal equipment, permanently flee without contact attacks, and return gear on death', async () => {
  const {gameFixture}=await import('./game-fixture.mjs');
  const {game,createPlayer,usePickup,combat}=await gameFixture();
  game.mode='play';
  const random=Math.random;
  try {
    for(const [kind,id] of [['weapon','flame'],['gear','helmet'],['shoes','nokia3310']]) {
      game.player=createPlayer();const p=game.player;p.x=200;p.y=170;
      if(kind==='weapon'){p.weapons=['sword',id];p.activeSlot=1;p.heat=80;}
      else {
        const pk={kind,x:200,y:170,...(kind==='gear'?{gearId:id}:{shoeId:id})};
        game.curFloor.pickups=[pk];usePickup(pk);
      }
      p.itemLevels[id]=5;
      const thief=makeEnemy('thief',{x:p.x+1,y:p.y},1);
      game.curFloor.enemies=[thief];Math.random=()=>0;
      combat.updateEnemies(1/60);
      assert.equal(thief.stolenItem.id,id);assert.equal(thief.state,'flee');
      if(kind==='weapon'){assert.deepEqual(p.weapons,['sword',null]);assert.equal(p.heat,0);}
      if(kind==='gear')assert.equal(p.headgear,null);
      if(kind==='shoes')assert.equal(p.shoes,null);
      p.invuln=0;const hp=p.hp;
      for(let i=0;i<180;i++)combat.updateEnemies(1/60);
      assert.equal(thief.state,'flee');assert.equal(p.hp,hp);
      p.weapons=['icehammer',null];p.activeSlot=0;p.atkCd=0;game.hitStop=0;
      thief.x=p.x+20;thief.y=p.y;thief.hp=200;
      combat.attack();assert.equal(thief.state,'flee');assert(thief.freezeT>0);
      combat.damageEnemy(thief,999);
      if(kind==='weapon')assert(p.weapons.includes(id));
      if(kind==='gear')assert.equal(p.headgear,id);
      if(kind==='shoes')assert.equal(p.shoes,id);
      assert.equal(p.itemLevels[id],5);
    }
  } finally {Math.random=random;}
});

test('mines arm, trigger universally, respect phase and walls, chain, expire and tolerate optional hosts', () => {
  function setup() {
    const fixture=meleeFixture('sword');fixture.game.mines=[];fixture.game.explosions=[];
    fixture.enemy.x=400;fixture.enemy.y=400;fixture.player.invuln=0;
    return fixture;
  }
  const mine=(x,y,armT=0)=>({x,y,r:12,blastR:44,armT,life:28,ownerName:'Dynamiter Mine'});
  {
    const {player,game,combat}=setup();
    game.mines=[mine(player.x,player.y,0.75)];
    combat.updateMines(0.75);assert.equal(player.hp,8);assert.equal(game.mines.length,1);
    combat.updateMines(1/60);assert.equal(player.hp,5);assert.equal(game.mines.length,0);
  }
  {
    const {player,enemy,game,combat}=setup();player.buff={id:'phase'};
    game.mines=[mine(player.x,player.y),mine(player.x+30,player.y),mine(player.x+60,player.y)];
    combat.updateMines(1/60);assert.equal(game.mines.length,3);
    enemy.x=player.x+5;enemy.y=player.y;
    combat.updateMines(1/60);assert.equal(game.mines.length,0);assert(enemy.hp<200);
    assert.equal(player.hp,8);assert.equal(game.explosions.length,3);
  }
  {
    const {player,enemy,game,combat}=setup();
    game.curFloor.grid[10][11]=T.WALL;
    enemy.x=291;enemy.y=240;player.x=250;player.y=240;
    game.mines=[mine(enemy.x,enemy.y)];combat.updateMines(1/60);
    assert.equal(player.hp,8);assert.equal(enemy.hp,190);
    game.mines=[{...mine(350,350),life:0.01}];combat.updateMines(0.02);assert.equal(game.mines.length,0);
    delete game.mines;delete game.explosions;assert.doesNotThrow(()=>combat.updateMines(1));
    const minimal=createCombat(game);assert.doesNotThrow(()=>minimal.updateMines(1));
  }
});

test('Dynamiters flee and plant capped mines, and effects clear on floor transitions', async () => {
  const {enemy,game,combat}=meleeFixture('sword','dynamiter');
  game.mines=[];enemy.mineCd=0;combat.updateEnemies(1/60);assert.equal(game.mines.length,1);
  for(let i=0;i<20;i++){enemy.mineCd=0;combat.updateEnemies(1/60);}
  assert.equal(game.mines.length,14);
  const {gameFixture}=await import('./game-fixture.mjs');
  const host=await gameFixture();host.game.mode='play';host.game.mines=[game.mines[0]];
  host.game.curFloor.enemies=[makeEnemy('dynamiter',{x:200,y:170},6,true)];
  host.game.curFloor.enemies[0].stolenItem={kind:'weapon',id:'sword'};
  host.renderer.draw(host.game);
  host.enterFloor(1,false);assert.equal(host.game.mines.length,0);
  assert(host.game.curFloor.enemies.every(e=>e.wardenBuffs.length===2));
});

test('every floor has one crowned boss, regular Wardens use 20% buffs and bosses use 50%', async () => {
  const random=Math.random;
  try {
    for(const roll of [0.1,0.5,0.9]) {
      Math.random=()=>roll;
      const normal=makeEnemy('lich',{x:120,y:120},9);
      for(const crowned of [false,true]) {
        const e=makeEnemy('lich',{x:120,y:120},9,true,false,crowned);
        const mult=crowned?1.5:1.2;
        assert.equal(e.isFloorBoss,crowned);
        assert.equal(e.hp,e.wardenBuffs.includes('hp')?Math.round(normal.hp*mult):normal.hp);
        assert.equal(e.dmg,e.wardenBuffs.includes('dmg')?Math.max(1,Math.round(normal.dmg*mult*10)/10):normal.dmg);
        assert.equal(e.spd,e.wardenBuffs.includes('spd')?normal.spd*mult:normal.spd);
        assert.equal(e.size,Math.round(normal.size*(crowned?1.28:1.16)));
        assert.equal(e.coins,Math.round(normal.coins*(crowned?1.8:1.25)));
      }
    }
  } finally {Math.random=random;}
  for(let depth=1;depth<=10;depth++) {
    const floor=generateDungeonFloor(depth);
    assert.equal(floor.enemies.filter(e=>e.isFloorBoss).length,1);
    assert(floor.enemies.every(e=>e.wardenBuffs.length===2));
    if(depth===7)assert(floor.enemies.some(e=>e.type==='dynamiter'));
  }
});

test('Crowns drop once from stage bosses and never appear in random or resonance loot', async () => {
  const {spawnLootAt,createTavernFloor}=await import('../src/world.js?v=12');
  const random=Math.random;
  try {
    let state=17;
    Math.random=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};
    for(let i=0;i<500;i++) {
      const pickups=[];
      spawnLootAt(pickups,100,100,10,{weapons:['sword'],headgear:'hat',itemLevels:{hat:1},crownLevel:1,lampLevel:6},true);
      assert(!pickups.some(p=>p.kind==='crown'||p.gearId==='crown'));
      assert.notEqual(createTavernFloor().merchant.offer.id,'crown');
    }
    for(const crowned of [false,true]) {
      const {enemy,game,combat}=meleeFixture('sword');enemy.isFloorBoss=crowned;
      combat.damageEnemy(enemy,999);combat.damageEnemy(enemy,999);
      assert.equal(game.curFloor.pickups.filter(p=>p.kind==='crown').length,crowned?1:0);
    }
  } finally {Math.random=random;}
});

test('Crown tributes pay only new tiers, Legendary Crown doubles speed and salvages for 150g', async () => {
  const {gameFixture}=await import('./game-fixture.mjs');
  const {game,createPlayer,usePickup,enterFloor,updatePlayer,input,findInteraction,startNewRun}=await gameFixture();
  game.mode='play';game.player=createPlayer();const p=game.player;
  p.headgear='hat';p.crownLevel=1;game.maxDepth=1;
  enterFloor(0,true);assert.equal(game.coins,150);
  enterFloor(0,true);assert.equal(game.coins,150);
  p.crownLevel=3;enterFloor(0,true);assert.equal(game.coins,450);
  p.crownLevel=6;enterFloor(0,true);assert.equal(game.coins,900);
  p.x=200;p.y=170;input.movement=()=>({x:1,y:0});
  updatePlayer(1/60);assert.equal(p.vx,216);
  const pk={kind:'crown',x:p.x,y:p.y};game.curFloor.pickups=[pk];
  assert(findInteraction().label.includes('+150g'));
  usePickup(pk);assert.equal(game.coins,1050);
  assert.equal(p.crownLevel,6);
  game.mode='gameover';startNewRun();assert.equal(game.crownTributeLevel,0);
});

test('victory pays the tier-scaled Crown bonus without an extra non-escape tribute', async () => {
  const {gameFixture}=await import('./game-fixture.mjs');
  for(const [level,bonus] of [[0,0],[1,350],[3,1050],[6,2500]]) {
    const {game,createPlayer,enterFloor,elements}=await gameFixture();
    game.mode='play';game.player=createPlayer();const p=game.player;
    p.headgear='hat';p.crownLevel=level;game.escapeMode=true;game.coins=20;
    enterFloor(0,true);
    assert.equal(game.mode,'victory');assert.equal(game.coins,20+5000+600+bonus);
    assert.equal(elements.get('endNote').textContent.includes('Crown bonus'),level>0);
  }
});

test('Warden recoloring caches each buff pair and boss variant and adds blood-red eyes', async () => {
  const {gameFixture}=await import('./game-fixture.mjs');
  const {game,renderer,metrics}=await gameFixture();
  game.curFloor.enemies=[makeEnemy('zombie',{x:200,y:170},1,true)];
  const e=game.curFloor.enemies[0];e.wardenBuffs=['hp','dmg'];e.hurtFlash=0;
  renderer.draw(game);assert.equal(metrics.imageReads,1);
  const eye=(3*16+5)*4;
  assert.deepEqual([...metrics.images[0].data.slice(eye,eye+3)],[240,22,42]);
  assert.deepEqual([...metrics.images[0].data.slice(0,3)],[8,5,12]);
  const canvases=metrics.canvasCreates;
  for(let i=0;i<60;i++){game.time=i/60;e.wardenBuffs.reverse();renderer.draw(game);}
  assert.equal(metrics.imageReads,1);assert.equal(metrics.canvasCreates,canvases);
  e.isFloorBoss=true;renderer.draw(game);assert.equal(metrics.imageReads,2);
  assert.deepEqual([...metrics.images[1].data.slice(eye,eye+3)],[255,24,48]);
  e.wardenBuffs=['hp','spd'];renderer.draw(game);assert.equal(metrics.imageReads,3);
});

test('oversized crowned Liches can traverse the narrowest dungeon corridors', () => {
  const {game,combat}=meleeFixture('sword');const f=game.curFloor;
  f.grid=Array.from({length:f.h},()=>Array(f.w).fill(T.WALL));
  for(let y=1;y<f.h-1;y++)f.grid[y][7]=T.FLOOR;
  const boss=makeEnemy('lich',{x:7.5*24,y:3.5*24},9,true,false,true);
  game.curFloor.enemies=[boss];game.player.x=7.5*24;game.player.y=11.5*24;
  for(let i=0;i<120;i++)combat.updateEnemies(1/60);
  assert(boss.y>3.5*24+25);
  assert.equal(collidesWorld(f,boss.x,boss.y,11),false);
});

test('collectible Crowns preserve hats, showcase briefly, stay at Legendary and reset per run', async () => {
  const {gameFixture}=await import('./game-fixture.mjs');
  const {SPRITES}=await import('../src/sprites.js?v=12');
  const {HEADGEAR,CROWN_MESSAGES}=await import('../src/content.js?v=12');
  const {game,createPlayer,usePickup,updatePlayer,refreshHud,renderer,elements,metrics,startNewRun}=await gameFixture();
  assert.equal(HEADGEAR.crown,undefined);assert.equal(CROWN_MESSAGES.length,6);
  game.mode='play';game.player=createPlayer();const p=game.player;
  p.headgear='hat';refreshHud();assert.equal(elements.get('crownPill').style.display,'none');
  function crownDraws(){metrics.draws=[];renderer.draw(game);return metrics.draws.filter(d=>d.source===SPRITES.gear_crown);}
  for(let level=1;level<=6;level++) {
    const pk={kind:'crown',x:p.x,y:p.y};game.curFloor.pickups=[pk];usePickup(pk);
    assert.equal(p.crownLevel,level);assert.equal(p.headgear,'hat');
    assert.equal(elements.get('toastDesc').textContent,CROWN_MESSAGES[level-1]);
    assert.equal(elements.get('crownPill').style.display,'');
    assert.equal(p.crownShowTimer,level<6?4.5:0);
    game.time=0;
    const draws=crownDraws();assert.equal(draws.length,1);assert.equal(draws[0].args[1],-15);
    // drawSprite centers a 14px Crown at -8px, safely above the existing hat.
    if(level<6) {
      p.crownShowTimer=0.5;game.time=1/14;assert.equal(crownDraws().length,0);
      updatePlayer(0.5);assert.equal(p.crownShowTimer,0);assert.equal(crownDraws().length,0);
    } else {
      updatePlayer(20);assert.equal(crownDraws().length,1);
    }
  }
  game.mode='gameover';startNewRun();
  assert.equal(game.player.crownLevel,0);assert.equal(game.player.crownShowTimer,0);
  assert.equal(elements.get('crownPill').style.display,'none');
});

test('the Barkeep shares one of 22 rumors consistently through healing and Tavern revisits', async () => {
  const {BARKEEP_RUMORS}=await import('../src/content.js?v=12');
  const {gameFixture}=await import('./game-fixture.mjs');
  const {game,createPlayer,interact,enterFloor,startNewRun,elements}=await gameFixture();
  assert.equal(BARKEEP_RUMORS.length,22);assert.equal(new Set(BARKEEP_RUMORS).size,22);
  game.mode='play';game.player=createPlayer();
  const keeper=game.curFloor.barkeep,rumor=keeper.rumor;
  assert(BARKEEP_RUMORS.includes(rumor));
  const approach=()=>{game.player.x=keeper.x+30;game.player.y=keeper.y;game.time=game.nextInteraction;};
  approach();interact();assert.equal(elements.get('toastDesc').textContent,'"'+rumor+'"');
  assert.equal(game.toastTimer,4.8);
  game.player.hp=2;interact();assert.equal(game.player.hp,game.player.maxHp);
  assert.equal(elements.get('toastDesc').textContent,'"Drink up. '+rumor+'"');
  enterFloor(1,false);enterFloor(0,true);
  assert.equal(game.curFloor.barkeep,keeper);assert.equal(keeper.rumor,rumor);
  const random=Math.random;
  try {Math.random=()=>0.999;game.mode='gameover';startNewRun();}
  finally {Math.random=random;}
  assert.notEqual(game.curFloor.barkeep,keeper);
  assert.equal(game.curFloor.barkeep.rumor,BARKEEP_RUMORS.at(-1));
});

test('Ash Wraith recolors use luminance ramps rather than its old green-cyan hue', async () => {
  const {gameFixture}=await import('./game-fixture.mjs');
  const {game,renderer,metrics}=await gameFixture();
  const body=(10*16+8)*4,eyes=(4*16+5)*4,transparent=(15*16+15)*4;
  metrics.pixelSource=(w,h)=>{
    const data=new Uint8ClampedArray(w*h*4).fill(255);
    data.set([60,180,190,255],body);data.set([60,180,190,255],eyes);data.set([80,90,100,0],transparent);
    return data;
  };
  const e=makeEnemy('wraith',{x:200,y:170},4,true);game.curFloor.enemies=[e];
  const lum=(0.299*60+0.587*180+0.114*190)/255;
  const t=(lum-0.16)/0.84;
  for(const [i,buffs,low,mid,high] of [
    [0,['hp','dmg'],[24,10,16],[118,28,44],[206,126,138]],
    [1,['hp','spd'],[16,10,30],[84,42,142],[182,142,224]],
    [2,['dmg','spd'],[14,16,26],[64,76,104],[188,198,218]]
  ]) {
    e.wardenBuffs=buffs;renderer.draw(game);
    const data=metrics.images[i].data;
    const from=t<0.55?low:mid,to=t<0.55?mid:high,seg=t<0.55?t/0.55:(t-0.55)/0.45;
    assert.deepEqual([...data.slice(body,body+3)],from.map((v,k)=>Math.round(v+(to[k]-v)*seg)));
    assert.deepEqual([...data.slice(eyes,eyes+3)],[240,22,42]);
    assert.deepEqual([...data.slice(transparent,transparent+4)],[80,90,100,0]);
  }
  const reads=metrics.imageReads,canvases=metrics.canvasCreates;
  for(let i=0;i<60;i++)renderer.draw(game);
  assert.equal(metrics.imageReads,reads);assert.equal(metrics.canvasCreates,canvases);
});

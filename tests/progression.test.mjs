import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createCombat } from '../src/combat.js?v=6';
import {
  T, collidesWorld, generateDungeonFloor, getNavigation, makeEnemy,
  tileIndex, updateFloorClearance
} from '../src/world.js?v=6';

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
  assert.equal(enemy.freezeT, 10);
  assert.equal(nearby.freezeT, 10);
  assert.equal(enemy.burnT, 0);
  assert.equal(game.iceZones.length, 1);
  assert.equal(game.iceZones[0].life, 20);
  assert.equal(game.iceZones[0].r, 56);

  const frozen = [enemy, nearby].map(e => [e.x, e.y, e.animT]);
  for (let frame = 0; frame < 599; frame++) combat.updateEnemies(1 / 60);
  assert.deepEqual([enemy, nearby].map(e => [e.x, e.y, e.animT]), frozen);
  assert.equal(game.hexes.length, 0);
  assert.equal(game.projectiles.length, 0);
  combat.updateEnemies(0.1);
  assert.equal(enemy.freezeT, 0);
  assert(enemy.animT > frozen[0][2]);
});

test('mud slow halves movement and repeated hits do not stack or refresh it', () => {
  const { player, enemy, game, combat } = meleeFixture('mudmud');
  combat.attack();
  assert.equal(enemy.mudSlowT, 10);

  enemy.x = player.x + 80;
  const before = enemy.x;
  combat.updateEnemies(1);
  assert.equal(enemy.mudSlowT, 9);
  assert(Math.abs(before - enemy.x - enemy.spd * 0.5) < 0.001);

  player.atkCd = 0;
  game.hitStop = 0;
  enemy.x = player.x + 22;
  combat.attack();
  assert.equal(enemy.mudSlowT, 9);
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
  assert.equal(player.dashTime, 0.34);
  assert.equal(player.invuln, 0.4);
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

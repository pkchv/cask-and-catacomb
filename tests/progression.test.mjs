import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createCombat } from '../src/combat.js?v=4';
import {
  T, collidesWorld, generateDungeonFloor, getNavigation, makeEnemy,
  tileIndex, updateFloorClearance
} from '../src/world.js?v=4';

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

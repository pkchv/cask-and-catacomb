import { SFX } from './audio.js';
import { activeWeapon, dashCooldown } from './content.js';
import { TILE, FINAL_DEPTH, clamp, dist, rand, randInt } from './util.js';
import {
  collidesWorld, getNavigation, hasLineOfSight, isPointSolid, makeEnemy, moveWithCollision,
  spawnLootAt, tileIndex, tilePoint
} from './world.js';

const angleTo = (a, b) => Math.atan2(b.y - a.y, b.x - a.x);
const angleDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

function pointToSegment(px, py, x1, y1, x2, y2) {
  const lengthSq = (x2 - x1) ** 2 + (y2 - y1) ** 2;
  if (lengthSq === 0) return dist(px, py, x1, y1);
  const t = clamp(((px - x1) * (x2 - x1) + (py - y1) * (y2 - y1)) / lengthSq, 0, 1);
  return dist(px, py, x1 + t * (x2 - x1), y1 + t * (y2 - y1));
}

export function createCombat(game, { particles, floatText, toast, refreshHud, gameOver }) {
  function damagePlayer(amount, source, backfire = false) {
    const p = game.player;
    if (game.mode !== 'play' || (!backfire && (p.invuln > 0 || p.dashTime > 0))) return false;
    const damage = p.headgear === 'helmet' ? Math.max(1, Math.round(amount * 0.75)) : amount;
    p.hp = Math.max(0, p.hp - damage);
    p.invuln = backfire ? 0.35 : 0.72;
    game.shake = Math.max(game.shake, 6);
    SFX.hurt();
    floatText(p.x, p.y - 16, '-' + damage, '#ff4757');
    particles(p.x, p.y, '#ff3d4e', 10, 95);
    refreshHud();
    if (p.hp === 0) gameOver(source);
    return true;
  }

  function breakProp(prop) {
    prop.hp = 0;
    SFX.smash();
    const f = game.curFloor;
    const { x, y } = prop;
    const chest = prop.type === 'chest';
    particles(x, y, chest ? '#ffd452' : '#9c6234', 12, 95);
    if (chest) {
      floatText(x, y - 14, 'TREASURE!', '#ffd452');
      spawnLootAt(f.pickups, x, y, Math.max(1, f.depth), game.player.headgear, true);
      for (let i = 0; i < 4; i++) {
        f.pickups.push({ kind: 'coin', val: 10, x, y, vx: rand(-70, 70), vy: rand(-70, 70), bob: 0 });
      }
      return;
    }

    const roll = Math.random();
    if (roll < 0.55) {
      const count = randInt(1, 3);
      for (let i = 0; i < count; i++) {
        f.pickups.push({ kind: 'coin', val: 5, x, y, vx: rand(-60, 60), vy: rand(-60, 60), bob: 0 });
      }
    } else if (roll < 0.72) {
      f.pickups.push({ kind: 'heart', x, y, bob: 0 });
    } else if (roll < 0.85) {
      f.pickups.push({ kind: 'vial', x, y, bob: 0 });
    } else if (f.depth > 0) {
      spawnLootAt(f.pickups, x, y, f.depth, game.player.headgear, true);
    }
  }

  function spawnNearEnemy(type, enemy, spread, mini = false) {
    const f = game.curFloor;
    const candidate = { x: enemy.x + rand(-spread, spread), y: enemy.y + rand(-spread, spread) };
    const position = collidesWorld(f, candidate.x, candidate.y, 8)
      ? tilePoint(f, tileIndex(f, enemy)) : candidate;
    f.enemies.push(makeEnemy(type, position, f.depth, false, mini));
  }

  function enemySlain(enemy) {
    const f = game.curFloor;
    const p = game.player;
    game.kills++;
    particles(enemy.x, enemy.y, enemy.type === 'sludge' ? '#52ff42' : '#d63349', 14, 110);

    if (enemy.type === 'sludge' && !enemy.isMini) {
      spawnNearEnemy('sludge', enemy, 8, true);
      spawnNearEnemy('sludge', enemy, 8, true);
      floatText(enemy.x, enemy.y - 16, 'SPLIT!', '#6eff54');
    }
    const position = collidesWorld(f, enemy.x, enemy.y, 4) ? tilePoint(f, tileIndex(f, enemy)) : enemy;
    const { x, y } = position;
    const multiplier = p.buff?.id === 'eclipse' ? 2 : 1;
    const total = (enemy.coins + enemy.stolenCoins) * multiplier;
    const count = clamp(Math.ceil(total / 8), 2, 7);
    for (let i = 0; i < count; i++) {
      const val = Math.floor(total / count) + (i < total % count ? 1 : 0);
      f.pickups.push({ kind: val >= 18 ? 'gem' : 'coin', val, x, y, vx: rand(-75, 75), vy: rand(-75, 75), bob: rand(0, 6) });
    }

    const roll = Math.random();
    if (roll < 0.13) f.pickups.push({ kind: 'heart', x, y, bob: 0 });
    else if (roll < 0.21) f.pickups.push({ kind: 'vial', x, y, bob: 0 });
    else if (roll < (p.headgear === 'hat' ? 0.34 : 0.27)) spawnLootAt(f.pickups, x, y, f.depth, p.headgear, true);

    if (enemy.isInitial && --f.initialFoes === 0 && f.depth < FINAL_DEPTH) {
      f.stairsOpen = true;
      SFX.unlock();
      game.shake = 5;
      toast('STAIRS UNLOCKED!', 'The iron grate opened. Descend to Floor -' + (f.depth + 1) + '.');
    }
    refreshHud();
  }

  function damageEnemy(enemy, amount, kx = 0, ky = 0, crit = false, burn = 0) {
    if (enemy.hp <= 0) return;
    if (enemy.type === 'knight' && enemy.shieldUp) {
      SFX.hit();
      floatText(enemy.x, enemy.y - 12, 'BLOCKED!', '#b0c8e8');
      particles(enemy.x, enemy.y, '#dce8ff', 6, 70);
      return;
    }

    const damage = Math.max(1, Math.round(amount * 10) / 10);
    enemy.hp -= damage;
    enemy.hurtFlash = 0.14;
    if (burn > 0) enemy.burnT = Math.max(enemy.burnT, burn);
    // Give flying enemies knockback only if their new position stays visible.
    moveWithCollision(game.curFloor, enemy, kx * 0.06, ky * 0.06, enemy.size * 0.35);
    SFX.hit();
    game.hitStop = Math.max(game.hitStop, crit ? 0.038 : 0.018);
    floatText(enemy.x + rand(-5, 5), enemy.y - 12, String(Math.ceil(damage)) + (crit ? '!' : ''), crit ? '#ffe14d' : '#ffffff');
    particles(enemy.x, enemy.y, enemy.type === 'sludge' ? '#6eff54' : '#ff4d5a', crit ? 10 : 6, 85);
    if (enemy.hp <= 0) enemySlain(enemy);
  }

  function dash(direction) {
    const p = game.player;
    if (game.mode !== 'play' || p.dashCd > 0 || p.stun > 0) return;
    const hasInput = Math.hypot(direction.x, direction.y) > 0.08;
    const angle = hasInput ? Math.atan2(direction.y, direction.x) : Math.atan2(p.fy, p.fx);
    p.fx = Math.cos(angle);
    p.fy = Math.sin(angle);
    p.dashCd = dashCooldown(p);
    p.dashTime = 0.17;
    p.invuln = Math.max(p.invuln, 0.24);
    p.dashVx = p.fx * 290;
    p.dashVy = p.fy * 290;
    SFX.dash();
    particles(p.x, p.y, '#8ce8ff', 8, 70);
  }

  function aimAngle(range) {
    const p = game.player;
    const f = game.curFloor;
    const facing = Math.atan2(p.fy, p.fx);
    let bestScore = Infinity;
    let angle = facing;
    for (const e of f.enemies) {
      if (e.hp <= 0) continue;
      const distance = dist(p.x, p.y, e.x, e.y);
      if (distance > range || !hasLineOfSight(f, p.x, p.y, e.x, e.y)) continue;
      const direction = angleTo(p, e);
      const score = distance + Math.abs(angleDiff(direction, facing)) * 34;
      if (score < bestScore) {
        bestScore = score;
        angle = direction;
      }
    }
    if (bestScore !== Infinity) return angle;
    const prop = f.props.find(e => e.hp > 0 && dist(p.x, p.y, e.x, e.y) < 46 && hasLineOfSight(f, p.x, p.y, e.x, e.y));
    return prop ? angleTo(p, prop) : facing;
  }

  function meleeAttack(w, angle, critChance, multiplier) {
    const p = game.player;
    const f = game.curFloor;
    SFX[w.id]();
    if (w.dashStep) moveWithCollision(f, p, p.fx * w.dashStep, p.fy * w.dashStep, 6.2);
    if (w.heatPerSwing) p.heat = Math.min(100, p.heat + w.heatPerSwing);
    game.slashes.push({ x: p.x, y: p.y, angle, arc: w.arc, range: w.range, color: w.color, life: 0.14, maxLife: 0.14 });

    for (const e of [...f.enemies]) {
      if (e.hp <= 0) continue;
      const d = dist(p.x, p.y, e.x, e.y);
      if (d > w.range + e.size * 0.55 || !hasLineOfSight(f, p.x, p.y, e.x, e.y)) continue;
      if (d >= 14 && Math.abs(angleDiff(angleTo(p, e), angle)) > w.arc * 0.58) continue;
      const critical = Math.random() < critChance;
      const fireWeakness = w.id === 'flame' && e.type === 'mummy' ? 1.8 : 1;
      damageEnemy(e, w.dmg * multiplier * (critical ? 1.65 : 1) * fireWeakness, p.fx * w.knock, p.fy * w.knock, critical, w.burn);
    }

    for (const prop of f.props) {
      if (prop.hp > 0 && dist(p.x + p.fx * 16, p.y + p.fy * 16, prop.x, prop.y) < 22 &&
          hasLineOfSight(f, p.x, p.y, prop.x, prop.y)) breakProp(prop);
    }
    if (w.id !== 'flame' || p.heat < 100) return;

    p.heat = 0;
    p.atkCd = 0.55;
    SFX.overheat();
    game.shake = Math.max(game.shake, 7);
    particles(p.x, p.y, '#ff6a1a', 26, 140);
    floatText(p.x, p.y - 22, 'OVERHEAT BACKFIRE!', '#ff5924');
    damagePlayer(1, 'Flame Sword Overheat', true);
    if (game.mode === 'play') nova(58, 5 * multiplier, 3, false, 4);
  }

  function nova(radius, damage, knock, critical, burn = 0) {
    const p = game.player;
    const f = game.curFloor;
    for (const e of [...f.enemies]) {
      if (e.hp > 0 && dist(p.x, p.y, e.x, e.y) < radius && hasLineOfSight(f, p.x, p.y, e.x, e.y)) {
        damageEnemy(e, damage, (e.x - p.x) * knock, (e.y - p.y) * knock, critical, burn);
      }
    }
  }

  function firePlayerShot(angle, speed, props) {
    const p = game.player;
    const f = game.curFloor;
    const vx = Math.cos(angle), vy = Math.sin(angle);
    const muzzleX = p.x + vx * 10, muzzleY = p.y + vy * 10;
    const clear = hasLineOfSight(f, p.x, p.y, muzzleX, muzzleY);
    game.projectiles.push({
      from: 'player', x: clear ? muzzleX : p.x, y: clear ? muzzleY : p.y,
      vx: vx * speed, vy: vy * speed, hit: new Set(), ...props
    });
  }

  function shootLaser(w, critical, multiplier) {
    const p = game.player;
    const f = game.curFloor;
    SFX.laser();
    game.shake = Math.max(game.shake, 4);
    p.instability = Math.min(100, p.instability + w.instabilityPerShot);
    let x = p.x, y = p.y;
    for (let d = 2; d <= w.range; d += 2) {
      const nextX = p.x + p.fx * d, nextY = p.y + p.fy * d;
      if (isPointSolid(f, nextX, nextY)) break;
      x = nextX;
      y = nextY;
    }
    game.beams.push({ x1: p.x, y1: p.y, x2: x, y2: y, life: 0.17, maxLife: 0.17, color: w.color });
    particles(x, y, '#48f5ff', 10, 100);

    for (const e of [...f.enemies]) {
      if (e.hp > 0 && pointToSegment(e.x, e.y, p.x, p.y, x, y) <= e.size * 0.62 + 6 &&
          hasLineOfSight(f, p.x, p.y, e.x, e.y)) {
        damageEnemy(e, w.dmg * multiplier * (critical ? 1.5 : 1), p.fx * 110, p.fy * 110, critical);
      }
    }
    for (const prop of f.props) {
      if (prop.hp > 0 && pointToSegment(prop.x, prop.y, p.x, p.y, x, y) <= 14 &&
          hasLineOfSight(f, p.x, p.y, prop.x, prop.y)) breakProp(prop);
    }

    if (p.instability < 100) return;
    p.instability = 0;
    p.stun = 0.55;
    SFX.overheat();
    game.shake = 10;
    particles(p.x, p.y, '#40f5ff', 32, 175);
    particles(p.x, p.y, '#ff47d7', 16, 130);
    floatText(p.x, p.y - 24, 'PLASMA BACKFIRE!', '#48f5ff');
    damagePlayer(2, 'Stray Laser Backfire', true);
    if (game.mode === 'play') nova(84, 14 * multiplier, 4, true);
  }

  function attack() {
    const p = game.player;
    if (game.mode !== 'play' || p.atkCd > 0 || p.stun > 0 || game.hitStop > 0) return;
    const w = activeWeapon(p);
    if (w.id === 'colt' && p.reloadTimer > 0) return;

    const speed = p.buff?.id === 'fast' ? 0.58 : 1;
    const multiplier = p.buff?.id === 'berserk' ? 2 : 1;
    const chance = (w.crit || 0.08) + (p.headgear === 'hat' ? 0.15 : 0);
    p.atkCd = w.cooldown * speed;
    p.swingAnim = 0.16;

    const angle = aimAngle(w.type === 'melee' ? 68 : 220);
    p.fx = Math.cos(angle);
    p.fy = Math.sin(angle);
    if (w.type === 'melee') {
      meleeAttack(w, angle, chance, multiplier);
      return;
    }

    const critical = Math.random() < chance;
    const damage = w.dmg * multiplier * (critical ? 1.6 : 1);
    if (w.id === 'bow') {
      SFX.arrow();
      firePlayerShot(angle, w.speed, { kind: 'arrow', dmg: damage, critical, pierce: w.pierce, bounces: w.bounces, color: w.color, life: 1.4 });
    } else if (w.id === 'colt') {
      p.coltAmmo--;
      SFX.colt();
      game.shake = Math.max(game.shake, 3.2);
      firePlayerShot(angle + rand(-0.06, 0.06), w.speed, { kind: 'bullet', dmg: damage, critical, pierce: 1, bounces: 0, color: '#ffe073', life: 0.9 });
      moveWithCollision(game.curFloor, p, -p.fx * w.recoil, -p.fy * w.recoil, 6.2);
      particles(p.x + p.fx * 12, p.y + p.fy * 12, w.color, 7, 90);
      if (Math.random() < 0.25) {
        firePlayerShot(angle + rand(-1.3, 1.3), 280, { kind: 'spark', dmg: 2.5 * multiplier, critical: false, pierce: 1, bounces: 2, color: '#ff9640', life: 0.65 });
      }
      if (p.coltAmmo === 0) {
        p.reloadTimer = w.reloadTime;
        SFX.reload();
        floatText(p.x, p.y - 16, 'RELOAD!', w.color);
      }
    } else if (w.id === 'laser') {
      shootLaser(w, critical, multiplier);
    }
  }

  function enemyShot(enemy, angle, speed, kind, color) {
    game.projectiles.push({
      from: 'enemy', kind, ownerName: enemy.name,
      x: enemy.x, y: enemy.y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
      dmg: enemy.dmg, color, life: 2.6, rot: 0
    });
  }

  function chaseEnemy(e, dt) {
    const f = game.curFloor;
    const p = game.player;
    const d = dist(e.x, e.y, p.x, p.y);
    if (d > TILE * 13 && e.state === 'idle') return;
    const angle = angleTo(e, p);
    const radius = e.size * 0.38;
    const visible = hasLineOfSight(f, e.x, e.y, p.x, p.y);
    const route = e.ai !== 'bat' && !hasLineOfSight(f, e.x, e.y, p.x, p.y, radius);
    if (Math.abs(p.x - e.x) > 3) e.facing = p.x >= e.x ? 1 : -1;
    let speed = e.spd;
    let heading = angle;
    let followRoute = route;

    switch (e.ai) {
      case 'thief':
        if (e.state === 'flee') {
          heading += Math.PI;
          speed *= 1.15;
          followRoute = false;
          if ((e.stateT -= dt) <= 0) e.state = 'chase';
        }
        break;
      case 'bat':
        heading += Math.sin(e.animT * 7 + e.x * 0.01) * 0.9;
        break;
      case 'ranged':
      case 'warlock':
      case 'lich': {
        const skeleton = e.ai === 'ranged';
        const lich = e.ai === 'lich';
        if (visible) {
          if (d < (skeleton ? 62 : lich ? 70 : 78)) {
            heading += Math.PI;
            speed *= skeleton || lich ? 0.7 : 0.8;
            followRoute = false;
          } else if (d <= (skeleton ? 110 : lich ? 125 : 130)) {
            speed = 0;
          }
        }
        if (visible && e.atkCd <= 0 && d < (skeleton ? 165 : lich ? 200 : 180)) {
          e.atkCd = skeleton ? 1.85 : lich ? 2.5 : 2.1;
          if (skeleton) enemyShot(e, angle, 165, 'bone', '#f0ebd8');
          else if (lich) {
            game.horrorFlicker = Math.max(game.horrorFlicker, 0.7);
            for (let k = 0; k < 5; k++) enemyShot(e, e.animT + k * 2 * Math.PI / 5, 110, 'skull', '#52f7ff');
            if (f.enemies.length < 10 && Math.random() < 0.35) {
              spawnNearEnemy('skeleton', e, 24);
              floatText(e.x, e.y - 18, 'ARISE!', '#52f7ff');
            }
          } else enemyShot(e, angle, 118, 'homing', '#cf5cff');
        }
        break;
      }
      case 'sludge':
        if (!e.isMini && (e.stateT -= dt) <= 0) {
          e.stateT = 2.4;
          game.puddles.push({ x: e.x, y: e.y + 4, r: 10, life: 4.5 });
        }
        break;
      case 'knight':
        if ((e.stateT -= dt) <= 0) {
          e.shieldUp = !e.shieldUp;
          e.stateT = e.shieldUp ? 1.5 : 2.3;
        }
        if (e.shieldUp) speed *= 0.52;
        break;
      case 'vampire':
        if (e.atkCd <= 0 && d < 150 && d > 48) {
          e.atkCd = 3.2;
          const a = rand(0, 2 * Math.PI);
          const x = p.x + Math.cos(a) * 42, y = p.y + Math.sin(a) * 42;
          if (!collidesWorld(f, x, y, 8) && hasLineOfSight(f, p.x, p.y, x, y)) {
            particles(e.x, e.y, '#9c2240', 12, 90);
            e.x = x;
            e.y = y;
            particles(e.x, e.y, '#ff3d5c', 12, 90);
            heading = angleTo(e, p);
            followRoute = false;
          }
        }
        break;
      case 'bear':
        if (e.state === 'charge') {
          heading = e.chargeAngle;
          speed = 165;
          followRoute = false;
          if ((e.stateT -= dt) <= 0) {
            e.state = 'chase';
            e.atkCd = 2;
          }
        } else if (visible && d < 85 && e.atkCd <= 0) {
          e.state = 'charge';
          e.stateT = 0.45;
          e.chargeAngle = angle;
        }
        break;
      case 'ogre':
        if (e.state === 'smashWindup') {
          speed = 0;
          if ((e.stateT -= dt) <= 0) {
            e.state = 'chase';
            e.atkCd = 2.2;
            game.shake = Math.max(game.shake, 7);
            SFX.smash();
            particles(e.x, e.y, '#d4b483', 16, 120);
            if (visible && d < 42) damagePlayer(e.dmg, 'Ogre Smash');
          }
        } else if (visible && d < 34 && e.atkCd <= 0) {
          e.state = 'smashWindup';
          e.stateT = 0.65;
        }
        break;
      case 'wolf':
      case 'minotaur': {
        const bull = e.ai === 'minotaur';
        if (e.state === 'stunned') {
          speed = 0;
          if ((e.stateT -= dt) <= 0) e.state = 'chase';
        } else if (e.state === 'telegraph') {
          speed = 0;
          if ((e.stateT -= dt) <= 0) {
            e.state = 'lunge';
            e.stateT = bull ? 1.1 : 0.34;
            e.chargeAngle = Math.atan2(e.telegraphY - e.y, e.telegraphX - e.x);
            if (bull) game.shake = Math.max(game.shake, 4);
          }
        } else if (e.state === 'lunge') {
          heading = e.chargeAngle;
          speed = bull ? 220 : 215;
          followRoute = false;
          if ((e.stateT -= dt) <= 0) {
            e.state = 'chase';
            e.atkCd = bull ? 1.7 : 1.4;
          }
        } else if (visible && d < (bull ? 140 : 95) && e.atkCd <= 0) {
          e.state = 'telegraph';
          e.stateT = bull ? 0.6 : 0.45;
          e.telegraphX = p.x;
          e.telegraphY = p.y;
        }
        break;
      }
    }

    if (speed > 0) {
      if (followRoute) {
        const nav = getNavigation(f, p);
        const next = nav.prev[tileIndex(f, e)];
        if (next >= 0) {
          const currentTile = tileIndex(f, e);
          const current = tilePoint(f, currentTile);
          const target = tilePoint(f, next);
          // Center the turn in the current corridor before crossing into the next tile.
          if (current.y !== target.y && Math.abs(current.x - e.x) > 2) target.y = current.y;
          if (current.x !== target.x && Math.abs(current.y - e.y) > 2) target.x = current.x;
          heading = angleTo(e, target);
        }
      }
      const hit = moveWithCollision(f, e, Math.cos(heading) * speed * dt, Math.sin(heading) * speed * dt, radius, e.ai === 'bat');
      if (hit && e.type === 'minotaur' && e.state === 'lunge') {
        e.state = 'stunned';
        e.stateT = 1.5;
        e.atkCd = 1.6;
        game.shake = Math.max(game.shake, 8);
        SFX.smash();
        floatText(e.x, e.y - 18, 'STUNNED!', '#ffe159');
        particles(e.x, e.y, '#ffe159', 14, 100);
      }
    }

    if (p.buff?.id === 'phase' || dist(e.x, e.y, p.x, p.y) >= e.size * 0.45 + 7 ||
        !hasLineOfSight(f, e.x, e.y, p.x, p.y)) return;
    if (!damagePlayer(e.dmg, e.name) || game.mode !== 'play') return;

    if (e.ai === 'thief' && e.state !== 'flee') {
      const stolen = Math.min(game.coins, randInt(10, 25));
      game.coins -= stolen;
      e.stolenCoins += stolen;
      if (stolen > 0) floatText(p.x, p.y - 18, 'STOLEN -' + stolen + 'g!', '#ffba42');
      e.state = 'flee';
      e.stateT = 2;
      refreshHud();
    } else if (e.ai === 'mummy') {
      p.slowTimer = 3;
      floatText(p.x, p.y - 24, 'CURSED SLOW!', '#c9e874');
    } else if (e.ai === 'vampire') {
      e.hp = Math.min(e.maxHp, e.hp + 3);
      floatText(e.x, e.y - 14, '+3 DRAIN', '#ff4778');
    } else if (e.ai === 'bear') {
      moveWithCollision(f, p, Math.cos(angle) * 18, Math.sin(angle) * 18, 6.2);
    }
  }

  function updateEnemies(dt) {
    const f = game.curFloor;
    for (let i = f.enemies.length - 1; i >= 0; i--) {
      const e = f.enemies[i];
      if (e.hp <= 0) {
        f.enemies.splice(i, 1);
        continue;
      }

      e.animT += dt;
      e.hurtFlash -= dt;
      e.atkCd -= dt;
      if (e.burnT > 0) {
        e.burnT -= dt;
        e.burnTick -= dt;
        if (Math.random() < 0.25) particles(e.x, e.y - 4, '#ff8b2b', 1, 30);
        if (e.burnTick <= 0) {
          e.burnTick = 0.55;
          damageEnemy(e, 1.2);
          if (e.hp <= 0) continue;
        }
      }
      chaseEnemy(e, dt);
      if (game.mode !== 'play') return;
      for (let j = 0; j < i; j++) {
        const other = f.enemies[j];
        if (other.hp <= 0) continue;
        const d = dist(e.x, e.y, other.x, other.y);
        if (d > 0.1 && d < 14) {
          const push = (14 - d) * 0.25 / d;
          moveWithCollision(f, e, (e.x - other.x) * push, (e.y - other.y) * push, e.size * 0.38);
        }
      }
    }
  }

  function updateProjectiles(dt) {
    const f = game.curFloor;
    const p = game.player;
    const shots = game.projectiles;
    for (let i = shots.length - 1; i >= 0; i--) {
      const shot = shots[i];
      shot.life -= dt;
      shot.rot = (shot.rot || 0) + dt * 14;
      if (shot.life <= 0) {
        shots.splice(i, 1);
        continue;
      }

      if (shot.kind === 'homing') {
        const heading = Math.atan2(shot.vy, shot.vx);
        const next = heading + clamp(angleDiff(angleTo(shot, p), heading), -2.2 * dt, 2.2 * dt);
        const speed = Math.hypot(shot.vx, shot.vy);
        shot.vx = Math.cos(next) * speed;
        shot.vy = Math.sin(next) * speed;
      }
      const x = shot.x + shot.vx * dt, y = shot.y + shot.vy * dt;
      const hitX = isPointSolid(f, x, shot.y);
      const hitY = isPointSolid(f, shot.x, y);
      if (!hasLineOfSight(f, shot.x, shot.y, x, y) || hitX || hitY) {
        particles(shot.x, shot.y, shot.color, 5, 65);
        if (shot.bounces > 0) {
          shot.bounces--;
          if (hitX || !hitY) shot.vx *= -1;
          if (hitY || !hitX) shot.vy *= -1;
          SFX.hit();
        } else shots.splice(i, 1);
        continue;
      }
      shot.x = x;
      shot.y = y;

      if (shot.from === 'player') {
        for (const prop of f.props) {
          if (prop.hp > 0 && dist(x, y, prop.x, prop.y) < 12 && hasLineOfSight(f, x, y, prop.x, prop.y)) breakProp(prop);
        }
        for (const e of [...f.enemies]) {
          if (e.hp <= 0 || shot.hit.has(e) || dist(x, y, e.x, e.y) >= e.size * 0.55 + 4 ||
              !hasLineOfSight(f, x, y, e.x, e.y)) continue;
          shot.hit.add(e);
          damageEnemy(e, shot.dmg, shot.vx * 0.28, shot.vy * 0.28, shot.critical);
          if (--shot.pierce <= 0) {
            shots.splice(i, 1);
            break;
          }
        }
      } else if (dist(x, y, p.x, p.y) < 9 && hasLineOfSight(f, x, y, p.x, p.y)) {
        damagePlayer(shot.dmg, shot.ownerName);
        particles(x, y, shot.color, 7, 80);
        shots.splice(i, 1);
        if (game.mode !== 'play') return;
      }
    }
  }

  return { attack, dash, damageEnemy, damagePlayer, updateEnemies, updateProjectiles };
}
